import { NextResponse } from "next/server";

import {
    CartError,
    clearCart,
    getCart,
} from "@/lib/store/cart/cart-service";
import { getCartRequestContext } from "@/lib/store/cart/cart-cookie";

function handleError(error: unknown) {
    if (error instanceof CartError) {
        return NextResponse.json(
            { success: false, message: error.message },
            { status: error.status },
        );
    }

    console.error("[CART_API]", error);

    return NextResponse.json(
        { success: false, message: "Something went wrong. Please try again." },
        { status: 500 },
    );
}

export async function GET() {
    try {
        const { identity } = await getCartRequestContext();
        const cart = await getCart(identity);

        return NextResponse.json({
            success: true,
            data: cart,
        });
    } catch (error) {
        return handleError(error);
    }
}

export async function DELETE() {
    try {
        const { identity } = await getCartRequestContext();
        const cart = await clearCart(identity);

        return NextResponse.json({
            success: true,
            message: "Cart cleared successfully.",
            data: cart,
        });
    } catch (error) {
        return handleError(error);
    }
}