import { connection, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import {
    AuthorizationError,
    requireAdmin,
} from "@/lib/auth/guards";

import { inventoryListQuerySchema } from "@/lib/validations/inventory";

// GET /api/admin/inventory
export async function GET(request: Request) {
    await connection();

    try {
        await requireAdmin(request.headers);

        const { searchParams } = new URL(request.url);

        const parsedQuery = inventoryListQuerySchema.safeParse({
            page: searchParams.get("page") ?? undefined,
            limit: searchParams.get("limit") ?? undefined,
            search: searchParams.get("search") ?? undefined,
            productStatus:
                searchParams.get("productStatus") ?? undefined,
            gender: searchParams.get("gender") ?? undefined,
            sortBy: searchParams.get("sortBy") ?? undefined,
            sortOrder: searchParams.get("sortOrder") ?? undefined,
        });

        if (!parsedQuery.success) {
            return NextResponse.json(
                {
                    message: "Invalid inventory query parameters.",
                    errors: parsedQuery.error.flatten(),
                },
                { status: 400 },
            );
        }

        const {
            page,
            limit,
            search,
            productStatus,
            gender,
            sortBy,
            sortOrder,
        } = parsedQuery.data;

        const skip = (page - 1) * limit;

        const where = {
            variant: {
                is: {
                    ...(search
                        ? {
                            OR: [
                                {
                                    sku: {
                                        contains: search,
                                        mode: "insensitive" as const,
                                    },
                                },
                                {
                                    product: {
                                        is: {
                                            name: {
                                                contains: search,
                                                mode: "insensitive" as const,
                                            },
                                        },
                                    },
                                },
                                {
                                    size: {
                                        is: {
                                            name: {
                                                contains: search,
                                                mode: "insensitive" as const,
                                            },
                                        },
                                    },
                                },
                                {
                                    color: {
                                        is: {
                                            name: {
                                                contains: search,
                                                mode: "insensitive" as const,
                                            },
                                        },
                                    },
                                },
                            ],
                        }
                        : {}),

                    ...(productStatus || gender
                        ? {
                            product: {
                                is: {
                                    ...(productStatus
                                        ? { status: productStatus }
                                        : {}),
                                    ...(gender ? { gender } : {}),
                                },
                            },
                        }
                        : {}),
                },
            },
        };

        const orderBy =
            sortBy === "productName"
                ? {
                    variant: {
                        product: {
                            name: sortOrder,
                        },
                    },
                }
                : sortBy === "quantity"
                    ? { quantity: sortOrder }
                    : { updatedAt: sortOrder };

        const [
            inventoryRecords,
            totalRecords,
            summaryRows,
        ] = await Promise.all([
            prisma.inventory.findMany({
                where,
                skip,
                take: limit,
                orderBy,

                select: {
                    id: true,
                    quantity: true,
                    reservedQuantity: true,
                    lowStockThreshold: true,
                    createdAt: true,
                    updatedAt: true,

                    variant: {
                        select: {
                            id: true,
                            sku: true,
                            price: true,
                            isActive: true,

                            product: {
                                select: {
                                    id: true,
                                    name: true,
                                    slug: true,
                                    status: true,
                                    gender: true,

                                    category: {
                                        select: {
                                            id: true,
                                            name: true,
                                        },
                                    },
                                },
                            },

                            size: {
                                select: {
                                    id: true,
                                    name: true,
                                    code: true,
                                },
                            },

                            color: {
                                select: {
                                    id: true,
                                    name: true,
                                    hexCode: true,
                                },
                            },
                        },
                    },
                },
            }),

            prisma.inventory.count({ where }),

            prisma.$queryRaw<
                {
                    totalVariants: number;
                    totalStock: bigint;
                    availableStock: bigint;
                    lowStockVariants: number;
                    outOfStockVariants: number;
                }[]
            >`
                SELECT
                    COUNT(*)::int AS "totalVariants",

                    COALESCE(
                        SUM(i.quantity),
                        0
                    )::bigint AS "totalStock",

                    COALESCE(
                        SUM(
                            GREATEST(
                                i.quantity - i."reservedQuantity",
                                0
                            )
                        ),
                        0
                    )::bigint AS "availableStock",

                    COUNT(*) FILTER (
                        WHERE
                            GREATEST(
                                i.quantity - i."reservedQuantity",
                                0
                            ) > 0
                            AND
                            GREATEST(
                                i.quantity - i."reservedQuantity",
                                0
                            ) <= i."lowStockThreshold"
                    )::int AS "lowStockVariants",

                    COUNT(*) FILTER (
                        WHERE
                            GREATEST(
                                i.quantity - i."reservedQuantity",
                                0
                            ) <= 0
                    )::int AS "outOfStockVariants"

                FROM inventory i
                INNER JOIN product_variants pv
                    ON pv.id = i."variantId"
                INNER JOIN products p
                    ON p.id = pv."productId"
            `,
        ]);

        const inventory = inventoryRecords.map((record) => {
            const availableQuantity = Math.max(
                record.quantity - record.reservedQuantity,
                0,
            );

            let stockStatus: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

            if (availableQuantity <= 0) {
                stockStatus = "OUT_OF_STOCK";
            } else if (
                availableQuantity <= record.lowStockThreshold
            ) {
                stockStatus = "LOW_STOCK";
            } else {
                stockStatus = "IN_STOCK";
            }

            return {
                ...record,
                availableQuantity,
                stockStatus,
            };
        });

        const summary = summaryRows[0];

        return NextResponse.json(
            {
                message: "Inventory retrieved successfully.",

                summary: {
                    totalVariants: summary?.totalVariants ?? 0,
                    totalStock: Number(summary?.totalStock ?? BigInt(0)),
                    availableStock: Number(
                        summary?.availableStock ?? BigInt(0),
                    ),
                    lowStockVariants:
                        summary?.lowStockVariants ?? 0,
                    outOfStockVariants:
                        summary?.outOfStockVariants ?? 0,
                },

                inventory,

                pagination: {
                    page,
                    limit,
                    totalRecords,
                    totalPages: Math.ceil(totalRecords / limit),
                    hasNextPage: page * limit < totalRecords,
                    hasPreviousPage: page > 1,
                },
            },
            {
                status: 200,
                headers: {
                    "Cache-Control": "no-store",
                },
            },
        );
    } catch (error) {
        if (error instanceof AuthorizationError) {
            return NextResponse.json(
                { message: error.message },
                { status: error.status },
            );
        }

        console.error("Admin inventory listing error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 },
        );
    }
}