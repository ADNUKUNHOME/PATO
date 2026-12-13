import { NextResponse } from "next/server";

import {
    addCartItem,
    CartError,
} from "@/lib/store/cart/cart-service";
import { getCartRequestContext } from "@/lib/store/cart/cart-cookie";
import { addCartItemSchema } from "@/lib/store/cart/cart-validation";

function handleError(error: unknown) {
    if (error instanceof CartError) {
        return NextResponse.json(
            { success: false, message: error.message },
            { status: error.status },
        );
    }

    console.error("[CART_ITEMS_API]", error);

    return NextResponse.json(
        { success: false, message: "Something went wrong. Please try again." },
        { status: 500 },
    );
}

export async function POST(request: Request) {
    try {
        const body: unknown = await request.json();
        const parsed = addCartItemSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid cart item details.",
                    errors: parsed.error.flatten(),
                },
                { status: 400 },
            );
        }

        const { identity } = await getCartRequestContext();

        const cart = await addCartItem(
            identity,
            parsed.data.variantId,
            parsed.data.quantity,
        );

        return NextResponse.json({
            success: true,
            message: "Item added to cart.",
            data: cart,
        });
    } catch (error) {
        if (error instanceof SyntaxError) {
            return NextResponse.json(
                { success: false, message: "Invalid JSON body." },
                { status: 400 },
            );
        }

        return handleError(error);
    }
}