
import type { CartIdentity } from "@/lib/store/cart/cart-types";

import type {
    CheckoutAddressInput,
    CheckoutRequestInput,
} from "./checkout-validation";

export type {
    CheckoutAddressInput,
    CheckoutRequestInput,
};

export type CheckoutIdentity = CartIdentity;

export interface CheckoutCreationResult {
    orderId: string;
    orderNumber: string;
    paymentId: string;
    amountInPaise: number;
    currency: string;
}
