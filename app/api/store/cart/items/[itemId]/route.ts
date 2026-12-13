import { NextResponse } from "next/server";

import {
    CartError,
    removeCartItem,
    updateCartItem,
} from "@/lib/store/cart/cart-service";
import { getCartRequestContext } from "@/lib/store/cart/cart-cookie";
import { updateCartItemSchema } from "@/lib/store/cart/cart-validation";

type RouteContext = {
    params: Promise<{
        itemId: string;
    }>;
};

function handleError(error: unknown) {
    if (error instanceof CartError) {
        return NextResponse.json(
            { success: false, message: error.message },
            { status: error.status },
        );
    }

    console.error("[CART_ITEM_API]", error);

    return NextResponse.json(
        { success: false, message: "Something went wrong. Please try again." },
        { status: 500 },
    );
}

export async function PATCH(
    request: Request,
    { params }: RouteContext,
) {
    try {
        const { itemId } = await params;

        if (!itemId?.trim()) {
            return NextResponse.json(
                { success: false, message: "Invalid cart item." },
                { status: 400 },
            );
        }

        const body: unknown = await request.json();
        const parsed = updateCartItemSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid quantity.",
                    errors: parsed.error.flatten(),
                },
                { status: 400 },
            );
        }

        const { identity } = await getCartRequestContext();

        const cart = await updateCartItem(
            identity,
            itemId,
            parsed.data.quantity,
        );

        return NextResponse.json({
            success: true,
            message: "Cart updated successfully.",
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

export async function DELETE(
    _request: Request,
    { params }: RouteContext,
) {
    try {
        const { itemId } = await params;

        if (!itemId?.trim()) {
            return NextResponse.json(
                { success: false, message: "Invalid cart item." },
                { status: 400 },
            );
        }

        const { identity } = await getCartRequestContext();
        const cart = await removeCartItem(identity, itemId);

        return NextResponse.json({
            success: true,
            message: "Item removed from cart.",
            data: cart,
        });
    } catch (error) {
        return handleError(error);
    }
}