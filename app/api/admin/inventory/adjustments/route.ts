import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import {
    AuthorizationError,
    requireAdmin,
} from "@/lib/auth/guards";

import { adjustInventorySchema } from "@/lib/validations/inventory";

class InventoryOperationError extends Error {
    constructor(
        public status: 400 | 404 | 409,
        message: string,
    ) {
        super(message);
        this.name = "InventoryOperationError";
    }
}

// POST /api/admin/inventory/adjustments
export async function POST(request: Request) {
    try {
        const currentUser = await requireAdmin();

        let body: unknown;

        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                { message: "Invalid JSON request body." },
                { status: 400 },
            );
        }

        const parsedBody = adjustInventorySchema.safeParse(body);

        if (!parsedBody.success) {
            return NextResponse.json(
                {
                    message: "Invalid inventory adjustment information.",
                    errors: parsedBody.error.flatten(),
                },
                { status: 400 },
            );
        }

        const data = parsedBody.data;

        const result = await prisma.$transaction(async (tx) => {
            // Confirm the variant exists.
            const variant = await tx.productVariant.findUnique({
                where: {
                    id: data.variantId,
                },
                select: {
                    id: true,
                    sku: true,
                    product: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
            });

            if (!variant) {
                throw new InventoryOperationError(
                    404,
                    "Product variant not found.",
                );
            }

            // Lock the inventory row to prevent concurrent stock updates.
            const inventoryRows = await tx.$queryRaw<
                {
                    id: string;
                    quantity: number;
                    reservedQuantity: number;
                    lowStockThreshold: number;
                    updatedAt: Date;
                }[]
            >`
                SELECT
    id,
    quantity,
    "reservedQuantity",
    "lowStockThreshold",
    "updatedAt"
FROM inventory
WHERE "variantId" = ${data.variantId}
FOR UPDATE
            `;

            const inventory = inventoryRows[0];

            if (!inventory) {
                throw new InventoryOperationError(
                    404,
                    "Inventory record not found for this product variant.",
                );
            }

            const previousQuantity = inventory.quantity;
            const reservedQuantity = inventory.reservedQuantity;

            let newQuantity: number;

            switch (data.type) {
                case "STOCK_IN":
                case "RETURN": {
                    newQuantity = previousQuantity + data.quantity!;
                    break;
                }

                case "STOCK_OUT": {
                    const availableQuantity =
                        previousQuantity - reservedQuantity;

                    if (data.quantity! > availableQuantity) {
                        throw new InventoryOperationError(
                            409,
                            `Insufficient available stock. Only ${availableQuantity} units are available.`,
                        );
                    }

                    newQuantity = previousQuantity - data.quantity!;
                    break;
                }

                case "ADJUSTMENT": {
                    newQuantity = data.newQuantity!;

                    if (newQuantity < reservedQuantity) {
                        throw new InventoryOperationError(
                            409,
                            `Stock cannot be lower than the ${reservedQuantity} reserved units.`,
                        );
                    }

                    break;
                }
            }

            if (newQuantity > 2_147_483_647) {
                throw new InventoryOperationError(
                    400,
                    "The resulting stock quantity exceeds the supported limit.",
                );
            }

            const quantityChange = newQuantity - previousQuantity;

            // Avoid creating meaningless zero-quantity movements.
            const updatedInventory =
                quantityChange === 0
                    ? inventory
                    : await tx.inventory.update({
                        where: {
                            id: inventory.id,
                        },
                        data: {
                            quantity: newQuantity,
                        },
                        select: {
                            id: true,
                            quantity: true,
                            reservedQuantity: true,
                            lowStockThreshold: true,
                            updatedAt: true,
                        },
                    });

            const movement =
                quantityChange === 0
                    ? null
                    : await tx.inventoryMovement.create({
                        data: {
                            inventoryId: inventory.id,
                            type: data.type,
                            quantity: quantityChange,
                            reason: data.reason || null,
                            createdByUserId: currentUser.id,
                        },
                        select: {
                            id: true,
                            type: true,
                            quantity: true,
                            reason: true,
                            createdAt: true,
                        },
                    });

            return {
                variant,
                previousQuantity,
                inventory: updatedInventory,
                movement,
            };
        });

        return NextResponse.json(
            {
                message: result.movement
                    ? "Inventory updated successfully."
                    : "Inventory quantity is already at the requested value.",
                ...result,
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

        if (error instanceof InventoryOperationError) {
            return NextResponse.json(
                { message: error.message },
                { status: error.status },
            );
        }

        console.error("Admin inventory adjustment error:", error);

        return NextResponse.json(
            { message: "Internal server error." },
            { status: 500 },
        );
    }
}