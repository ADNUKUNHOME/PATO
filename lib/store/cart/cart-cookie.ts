import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";

import { auth } from "@/lib/auth";
import type { CartIdentity } from "@/lib/store/cart/cart-types";

export const CART_COOKIE_NAME = "pato_cart";
export const CART_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export function hashCartToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
}

function createCartToken() {
    return randomBytes(32).toString("hex");
}

export async function getCartRequestContext(): Promise<{
    identity: CartIdentity;
    guestToken: string | null;
}> {
    const requestHeaders = await headers();
    const session = await auth.api.getSession({
        headers: requestHeaders,
    });

    if (session?.user?.id) {
        const cookieStore = await cookies();

        return {
            identity: {
                type: "user",
                userId: session.user.id,
            },
            guestToken: cookieStore.get(CART_COOKIE_NAME)?.value ?? null,
        };
    }

    const cookieStore = await cookies();
    let guestToken = cookieStore.get(CART_COOKIE_NAME)?.value;

    if (!guestToken || !/^[a-f0-9]{64}$/.test(guestToken)) {
        guestToken = createCartToken();

        cookieStore.set(CART_COOKIE_NAME, guestToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: CART_COOKIE_MAX_AGE,
        });
    }

    return {
        identity: {
            type: "guest",
            guestTokenHash: hashCartToken(guestToken),
        },
        guestToken,
    };
}

export async function clearGuestCartCookie() {
    const cookieStore = await cookies();

    cookieStore.set(CART_COOKIE_NAME, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
    });
}