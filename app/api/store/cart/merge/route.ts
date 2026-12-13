import { NextResponse } from "next/server";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import {
    clearGuestCartCookie,
    getCartRequestContext,
    hashCartToken,
} from "@/lib/store/cart/cart-cookie";
import {
    CartError,
    getCart,
    mergeGuestCart,
} from "@/lib/store/cart/cart-service";

function handleError(error: unknown) {
    if (error instanceof CartError) {
        return NextResponse.json(
            { success: false, message: error.message },
            { status: error.status },
        );
    }

    console.error("[CART_MERGE_API]", error);

    return NextResponse.json(
        { success: false, message: "Unable to merge your cart. Please try again." },
        { status: 500 },
    );
}

export async function POST() {
    try {
        const session = await auth.api.getSession({
            headers: await headers(),
        });

        if (!session?.user?.id) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Please sign in before merging your cart.",
                },
                { status: 401 },
            );
        }

        const { guestToken } = await getCartRequestContext();

        if (!guestToken || !/^[a-f0-9]{64}$/.test(guestToken)) {
            const cart = await getCart({
                type: "user",
                userId: session.user.id,
            });

            return NextResponse.json({
                success: true,
                message: "Your cart is up to date.",
                data: cart,
            });
        }

        const cart = await mergeGuestCart(
            session.user.id,
            hashCartToken(guestToken),
        );

        await clearGuestCartCookie();

        return NextResponse.json({
            success: true,
            message: "Your cart has been merged successfully.",
            data: cart,
        });
    } catch (error) {
        return handleError(error);
    }
}