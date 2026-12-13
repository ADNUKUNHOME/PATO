export type CartIdentity =
    | {
        type: "user";
        userId: string;
    }
    | {
        type: "guest";
        guestTokenHash: string;
    };

export type CartItemInput = {
    variantId: string;
    quantity: number;
};

export type CartItemUpdateInput = {
    quantity: number;
};