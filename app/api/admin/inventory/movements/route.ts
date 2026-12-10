
import { connection, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import {
    AuthorizationError,
    requireAdmin,
} from "@/lib/auth/guards";

import { inventoryMovementQuerySchema } from "@/lib/validations/inventory";

// GET /api/admin/inventory/movements
export async function GET(request: Request) {
    await connection();

    try {
        await requireAdmin(request.headers);

        const { searchParams } = new URL(request.url);

        const parsedQuery = inventoryMovementQuerySchema.safeParse({
            page: searchParams.get("page") ?? undefined,
            limit: searchParams.get("limit") ?? undefined,
            search: searchParams.get("search") ?? undefined,
            type: searchParams.get("type") ?? undefined,
            startDate: searchParams.get("startDate") ?? undefined,
            endDate: searchParams.get("endDate") ?? undefined,
        });

        if (!parsedQuery.success) {
            return NextResponse.json(
                {
                    message: "Invalid inventory movement query parameters.",
                    errors: parsedQuery.error.flatten(),
                },
                { status: 400 },
            );
        }

        const {
            page,
            limit,
            search,
            type,
            startDate,
            endDate,
        } = parsedQuery.data;

        const skip = (page - 1) * limit;

        // Date filters use UTC boundaries.
        // End date is exclusive so the entire selected day is included.
        const startDateTime = startDate
            ? new Date(`${startDate}T00:00:00.000Z`)
            : undefined;

        const endDateTime = endDate
            ? new Date(`${endDate}T00:00:00.000Z`)
            : undefined;

        if (endDateTime) {
            endDateTime.setUTCDate(endDateTime.getUTCDate() + 1);
        }

        const where: NonNullable<
            Parameters<typeof prisma.inventoryMovement.findMany>[0]
        >["where"] = {
            ...(type ? { type } : {}),

            ...(startDateTime || endDateTime
                ? {
                    createdAt: {
                        ...(startDateTime
                            ? { gte: startDateTime }
                            : {}),
                        ...(endDateTime
                            ? { lt: endDateTime }
                            : {}),
                    },
                }
                : {}),

            ...(search
                ? {
                    OR: [
                        {
                            reason: {
                                contains: search,
                                mode: "insensitive" as const,
                            },
                        },
                        {
                            inventory: {
                                is: {
                                    variant: {
                                        is: {
                                            sku: {
                                                contains: search,
                                                mode: "insensitive" as const,
                                            },
                                        },
                                    },
                                },
                            },
                        },
                        {
                            inventory: {
                                is: {
                                    variant: {
                                        is: {
                                            product: {
                                                is: {
                                                    name: {
                                                        contains: search,
                                                        mode: "insensitive" as const,
                                                    },
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                        {
                            inventory: {
                                is: {
                                    variant: {
                                        is: {
                                            size: {
                                                is: {
                                                    name: {
                                                        contains: search,
                                                        mode: "insensitive" as const,
                                                    },
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                        {
                            inventory: {
                                is: {
                                    variant: {
                                        is: {
                                            color: {
                                                is: {
                                                    name: {
                                                        contains: search,
                                                        mode: "insensitive" as const,
                                                    },
                                                },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    ],
                }
                : {}),
        };

        const [movementRecords, totalRecords] = await Promise.all([
            prisma.inventoryMovement.findMany({
                where,

                skip,
                take: limit,

                // Newest movements first.
                // ID provides deterministic ordering when timestamps match.
                orderBy: [
                    { createdAt: "desc" },
                    { id: "desc" },
                ],

                select: {
                    id: true,
                    type: true,
                    quantity: true,
                    reason: true,
                    referenceType: true,
                    referenceId: true,
                    createdAt: true,

                    inventory: {
                        select: {
                            id: true,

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
                    },

                    createdBy: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
            }),

            prisma.inventoryMovement.count({ where }),
        ]);

        const movements = movementRecords.map((record) => ({
            id: record.id,
            type: record.type,

            // This is the signed quantity stored in the movement record.
            // Do not calculate it from current inventory.
            quantity: record.quantity,

            reason: record.reason,
            referenceType: record.referenceType,
            referenceId: record.referenceId,
            createdAt: record.createdAt,

            inventory: record.inventory,

            createdBy: record.createdBy,
        }));

        return NextResponse.json(
            {
                message: "Inventory movements retrieved successfully.",

                movements,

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

        console.error("Admin inventory movement listing error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 },
        );
    }
}
