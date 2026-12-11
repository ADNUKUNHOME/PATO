import "server-only";

import type { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export type StoreGender = "MEN" | "WOMEN";

export type StoreProductSort = "NEWEST" | "OLDEST";

type GetStoreProductsOptions = {
    page?: number;
    pageSize?: number;
    gender?: StoreGender;
    categorySlug?: string;
    search?: string;
    sort?: StoreProductSort;
};

export async function getStoreProducts({
    page = 1,
    pageSize = 12,
    gender,
    categorySlug,
    search,
    sort = "NEWEST",
}: GetStoreProductsOptions = {}) {
    const safePage = Math.max(1, Math.floor(page));
    const safePageSize = Math.min(
        48,
        Math.max(1, Math.floor(pageSize))
    );

    const where: Prisma.ProductWhereInput = {
        status: "ACTIVE",

        category: {
            isActive: true,
            ...(categorySlug ? { slug: categorySlug } : {}),
        },

        variants: {
            some: {
                isActive: true,
            },
        },

        ...(gender
            ? {
                gender: {
                    in: [gender, "UNISEX"],
                },
            }
            : {}),

        ...(search?.trim()
            ? {
                OR: [
                    {
                        name: {
                            contains: search.trim(),
                            mode: "insensitive",
                        },
                    },
                    {
                        shortDescription: {
                            contains: search.trim(),
                            mode: "insensitive",
                        },
                    },
                ],
            }
            : {}),
    };

    const orderBy =
        sort === "OLDEST"
            ? { publishedAt: "asc" as const }
            : { publishedAt: "desc" as const };

    const [products, total] = await Promise.all([
        prisma.product.findMany({
            where,
            orderBy: [
                orderBy,
                { createdAt: "desc" },
            ],
            skip: (safePage - 1) * safePageSize,
            take: safePageSize,

            select: {
                id: true,
                name: true,
                slug: true,
                shortDescription: true,
                gender: true,
                publishedAt: true,

                category: {
                    select: {
                        name: true,
                        slug: true,
                    },
                },

                images: {
                    where: {
                        OR: [
                            {
                                variantId: null,
                            },
                            {
                                variant: {
                                    isActive: true,
                                },
                            },
                        ],
                    },
                    orderBy: [
                        {
                            variantId: "asc",
                        },
                        {
                            isPrimary: "desc",
                        },
                        {
                            sortOrder: "asc",
                        },
                    ],
                    take: 1,
                    select: {
                        url: true,
                        altText: true,
                    },
                },

                variants: {
                    where: {
                        isActive: true,
                    },
                    orderBy: {
                        sortOrder: "asc",
                    },
                    select: {
                        price: true,
                        compareAtPrice: true,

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
                                slug: true,
                                hexCode: true,
                            },
                        },

                        inventory: {
                            select: {
                                quantity: true,
                                reservedQuantity: true,
                            },
                        },
                    },
                },
            },
        }),

        prisma.product.count({ where }),
    ]);

    const items = products.map((product) => {
        const variants = product.variants;

        const prices = variants.map((variant) =>
            Number(variant.price.toString())
        );

        const lowestPrice = Math.min(...prices);

        const allPricesEqual = prices.every(
            (price) => price === prices[0]
        );

        const compareAtPrices = variants.map((variant) =>
            variant.compareAtPrice
                ? Number(variant.compareAtPrice.toString())
                : null
        );

        const allCompareAtPricesEqual =
            compareAtPrices.every(
                (price) => price === compareAtPrices[0]
            );

        const consistentOriginalPrice =
            allPricesEqual &&
                allCompareAtPricesEqual &&
                compareAtPrices[0] !== null &&
                compareAtPrices[0] > lowestPrice
                ? compareAtPrices[0]
                : null;

        const availableStock = variants.reduce(
            (totalStock, variant) => {
                const quantity =
                    variant.inventory?.quantity ?? 0;

                const reserved =
                    variant.inventory?.reservedQuantity ?? 0;

                return totalStock + Math.max(0, quantity - reserved);
            },
            0
        );

        const sizes = Array.from(
            new Map(
                variants
                    .filter((variant) => variant.size)
                    .map((variant) => [
                        variant.size!.id,
                        variant.size!,
                    ])
            ).values()
        );

        const colors = Array.from(
            new Map(
                variants
                    .filter((variant) => variant.color)
                    .map((variant) => [
                        variant.color!.id,
                        variant.color!,
                    ])
            ).values()
        );

        return {
            id: product.id,
            name: product.name,
            slug: product.slug,
            shortDescription: product.shortDescription,
            gender: product.gender,
            publishedAt: product.publishedAt,

            category: product.category,

            image: product.images[0] ?? null,

            pricing: {
                type: allPricesEqual ? "FIXED" as const : "FROM" as const,
                amount: lowestPrice.toFixed(2),
                compareAtPrice:
                    consistentOriginalPrice?.toFixed(2) ?? null,
            },

            availability: {
                inStock: availableStock > 0,
            },

            sizes,
            colors,
        };
    });

    return {
        items,
        pagination: {
            page: safePage,
            pageSize: safePageSize,
            total,
            totalPages: Math.ceil(total / safePageSize),
            hasNextPage: safePage * safePageSize < total,
            hasPreviousPage: safePage > 1,
        },
    };
}



export async function getStoreProductBySlug(slug: string) {
    const product = await prisma.product.findFirst({
        where: {
            slug,
            status: "ACTIVE",
            category: {
                isActive: true,
            },
            variants: {
                some: {
                    isActive: true,
                },
            },
        },
        select: {
            id: true,
            name: true,
            slug: true,
            shortDescription: true,
            description: true,
            gender: true,
            material: true,
            fit: true,
            careInstructions: true,
            attributes: true,
            seoTitle: true,
            seoDescription: true,

            category: {
                select: {
                    name: true,
                    slug: true,
                },
            },

            images: {
                where: {
                    OR: [
                        { variantId: null },
                        {
                            variant: {
                                isActive: true,
                            },
                        },
                    ],
                },
                orderBy: [
                    { isPrimary: "desc" },
                    { sortOrder: "asc" },
                ],
                select: {
                    id: true,
                    variantId: true,
                    url: true,
                    altText: true,
                    isPrimary: true,
                    sortOrder: true,
                },
            },

            variants: {
                where: {
                    isActive: true,
                },
                orderBy: {
                    sortOrder: "asc",
                },
                select: {
                    id: true,
                    sku: true,
                    price: true,
                    compareAtPrice: true,
                    currency: true,

                    size: {
                        select: {
                            id: true,
                            name: true,
                            code: true,
                            type: true,
                            sortOrder: true,
                        },
                    },

                    color: {
                        select: {
                            id: true,
                            name: true,
                            slug: true,
                            hexCode: true,
                        },
                    },

                    inventory: {
                        select: {
                            quantity: true,
                            reservedQuantity: true,
                        },
                    },
                },
            },
        },
    });

    if (!product) {
        return null;
    }

    // Convert Prisma Decimal values into serializable strings.
    const variants = product.variants.map((variant) => {
        const quantity = variant.inventory?.quantity ?? 0;
        const reserved = variant.inventory?.reservedQuantity ?? 0;
        const availableStock = Math.max(0, quantity - reserved);

        return {
            id: variant.id,
            sku: variant.sku,
            price: variant.price.toString(),
            compareAtPrice:
                variant.compareAtPrice?.toString() ?? null,
            currency: variant.currency,
            size: variant.size,
            color: variant.color,
            availableStock,
            inStock: availableStock > 0,
        };
    });

    const sizes = Array.from(
        new Map(
            variants
                .filter((variant) => variant.size)
                .map((variant) => [
                    variant.size!.id,
                    variant.size!,
                ])
        ).values()
    );

    const colors = Array.from(
        new Map(
            variants
                .filter((variant) => variant.color)
                .map((variant) => [
                    variant.color!.id,
                    variant.color!,
                ])
        ).values()
    );

    return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        shortDescription: product.shortDescription,
        description: product.description,
        gender: product.gender,
        material: product.material,
        fit: product.fit,
        careInstructions: product.careInstructions,
        attributes: product.attributes,
        seoTitle: product.seoTitle,
        seoDescription: product.seoDescription,
        category: product.category,
        images: product.images,
        variants,
        sizes,
        colors,
    };
}


export type StoreProductDetail = NonNullable<
    Awaited<ReturnType<typeof getStoreProductBySlug>>
>;