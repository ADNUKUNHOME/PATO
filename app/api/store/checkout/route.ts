
import { NextResponse } from "next/server";
import { Prisma } from "@/app/generated/prisma/client";

import { getCartRequestContext } from "@/lib/store/cart/cart-cookie";
import { createCheckout } from "@/lib/checkout/checkout-service";
import { CheckoutError } from "@/lib/checkout/checkout-service-errors";

function handleError(error: unknown) {
    if (error instanceof CheckoutError) {
        return NextResponse.json(
            {
                success: false,
                message: error.message,
            },
            { status: error.status },
        );
    }

    if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034"
    ) {
        return NextResponse.json(
            {
                success: false,
                message:
                    "Checkout encountered a temporary conflict. Please try again.",
            },
            { status: 409 },
        );
    }

    console.error("[CHECKOUT_API]", error);

    return NextResponse.json(
        {
            success: false,
            message: "Unable to process checkout. Please try again.",
        },
        { status: 500 },
    );
}

export async function POST(request: Request) {
    try {
        const contentType = request.headers.get("content-type");

        if (!contentType?.includes("application/json")) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Content-Type must be application/json.",
                },
                { status: 415 },
            );
        }

        const requestKey =
            request.headers.get("Idempotency-Key") ?? "";

        let body: unknown;

        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                {
                    success: false,
                    message: "Invalid JSON request body.",
                },
                { status: 400 },
            );
        }

        const { identity } = await getCartRequestContext();

        const result = await createCheckout(
            identity,
            body,
            requestKey,
        );

        return NextResponse.json(
            {
                success: true,
                message: "Checkout initialized successfully.",
                data: result,
            },
            { status: 201 },
        );
    } catch (error) {
        return handleError(error);
    }
}
