
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

import {
    requireAdmin,
    AuthorizationError,
} from "@/lib/auth/guards";

import { updateProductImageSchema } from "@/lib/validations/product";

import { Prisma } from "@/app/generated/prisma/client";

type RouteContext = {
    params: Promise<{
        productId: string;
        imageId: string;
    }>;
};

export async function PATCH(
    request: Request,
    { params }: RouteContext,
) {
    try {
        await requireAdmin();

        const { productId, imageId } = await params;

        if (!productId?.trim() || !imageId?.trim()) {
            return NextResponse.json(
                { message: "Invalid product or image ID." },
                { status: 400 },
            );
        }

        let body: unknown;

        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                { message: "Invalid JSON request body." },
                { status: 400 },
            );
        }

        const validation = updateProductImageSchema.safeParse(body);

        if (!validation.success) {
            return NextResponse.json(
                {
                    message: "Validation failed.",
                    errors: validation.error.flatten(),
                },
                { status: 400 },
            );
        }

        const {
            altText,
            sortOrder,
            isPrimary,
        } = validation.data;

        const result = await prisma.$transaction(async (tx) => {
            // Lock the parent product to serialize image updates
            // belonging to this product.
            const products = await tx.$queryRaw<
                Array<{ id: string }>
            >`
                SELECT "id"
                FROM "products"
                WHERE "id" = ${productId}
                FOR UPDATE
            `;

            if (products.length === 0) {
                return {
                    type: "PRODUCT_NOT_FOUND" as const,
                };
            }

            // Ensure the image belongs to the requested product.
            const existingImage = await tx.productImage.findFirst({
                where: {
                    id: imageId,
                    productId,
                },
                select: {
                    id: true,
                    variantId: true,
                },
            });

            if (!existingImage) {
                return {
                    type: "IMAGE_NOT_FOUND" as const,
                };
            }

            const data: Prisma.ProductImageUpdateInput = {};

            if (altText !== undefined) {
                data.altText = altText;
            }

            if (sortOrder !== undefined) {
                data.sortOrder = sortOrder;
            }

            if (isPrimary === true) {
                // Demote the existing primary image within
                // this exact product or variant collection.
                await tx.productImage.updateMany({
                    where: {
                        productId,
                        variantId: existingImage.variantId,
                        id: {
                            not: imageId,
                        },
                        isPrimary: true,
                    },
                    data: {
                        isPrimary: false,
                    },
                });

                data.isPrimary = true;
            } else if (isPrimary === false) {
                data.isPrimary = false;
            }

            const updatedImage = await tx.productImage.update({
                where: {
                    id: imageId,
                },
                data,
            });

            return {
                type: "SUCCESS" as const,
                image: updatedImage,
            };
        });

        if (result.type === "PRODUCT_NOT_FOUND") {
            return NextResponse.json(
                { message: "Product not found." },
                { status: 404 },
            );
        }

        if (result.type === "IMAGE_NOT_FOUND") {
            return NextResponse.json(
                {
                    message:
                        "Image not found for the specified product.",
                },
                { status: 404 },
            );
        }

        return NextResponse.json(
            {
                message: "Product image updated successfully.",
                image: result.image,
            },
            { status: 200 },
        );
    } catch (error) {
        if (error instanceof AuthorizationError) {
            return NextResponse.json(
                { message: error.message },
                { status: error.status },
            );
        }

        if (
            error instanceof Prisma.PrismaClientKnownRequestError
        ) {
            if (error.code === "P2002") {
                return NextResponse.json(
                    {
                        message:
                            "The update conflicts with an existing image or primary-image constraint.",
                    },
                    { status: 409 },
                );
            }

            if (error.code === "P2025") {
                return NextResponse.json(
                    { message: "Product image not found." },
                    { status: 404 },
                );
            }
        }

        console.error(
            "PATCH /api/admin/products/[productId]/images/[imageId] error:",
            error,
        );

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 },
        );
    }
}
