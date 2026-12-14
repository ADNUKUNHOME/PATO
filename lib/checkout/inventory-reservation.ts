
import "server-only";

import { Prisma } from "@/app/generated/prisma/client";
import { CheckoutError } from "./checkout-service-errors";


type Transaction = Prisma.TransactionClient;

export interface InventoryReservationItem {
    variantId: string;
    quantity: number;
}

export async function reserveInventory(
    tx: Transaction,
    items: InventoryReservationItem[],
) {
    for (const item of items) {
        const updated = await tx.$executeRaw`
            UPDATE "inventory"
            SET
                "reservedQuantity" = "reservedQuantity" + ${item.quantity},
                "updatedAt" = CURRENT_TIMESTAMP
            WHERE
                "variantId" = ${item.variantId}
                AND ("quantity" - "reservedQuantity") >= ${item.quantity}
        `;

        if (updated !== 1) {
            throw new CheckoutError(
                "Some items are no longer available in the requested quantity. Please review your cart.",
                409,
            );
        }
    }
}
