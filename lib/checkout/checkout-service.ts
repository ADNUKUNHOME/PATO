
import "server-only";

import { createHash, randomBytes } from "node:crypto";

import {
    Prisma,
    ProductStatus,
} from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { CartIdentity } from "@/lib/store/cart/cart-types";

import {
    checkoutIdempotencyKeySchema,
    checkoutRequestSchema,
} from "./checkout-validation";
import { CheckoutError } from "./checkout-service-errors";
import { reserveInventory } from "./inventory-reservation";

const RESERVATION_MINUTES = 15;

function createOrderNumber() {
    return `PATO-${Date.now()}-${randomBytes(3)
        .toString("hex")
        .toUpperCase()}`;
}

function createPaymentIdempotencyKey(
    identity: CartIdentity,
    requestKey: string,
) {
    const scope =
        identity.type === "user"
            ? `user:${identity.userId}`
            : `guest:${identity.guestTokenHash}`;

    return createHash("sha256")
        .update(`${scope}:${requestKey}`)
        .digest("hex");
}

function toOptionalString(value?: string | null) {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
}

function toAmountInPaise(amount: Prisma.Decimal) {
    const paise = Number(amount.mul(100).toFixed(0));

    if (!Number.isSafeInteger(paise) || paise <= 0) {
        throw new CheckoutError(
            "The checkout amount is invalid.",
            400,
        );
    }

    return paise;
}

function getReservationExpiry() {
    return new Date(
        Date.now() + RESERVATION_MINUTES * 60 * 1000,
    );
}

async function findExistingCheckout(
    idempotencyKey: string,
) {
    return prisma.payment.findUnique({
        where: { idempotencyKey },
        include: {
            order: true,
        },
    });
}

function existingCheckoutResult(
    payment: NonNullable<
        Awaited<ReturnType<typeof findExistingCheckout>>
    >,
) {
    const order = payment.order;

    const reservationIsActive =
        order.status === "PENDING_PAYMENT" &&
        order.stockReleasedAt === null &&
        order.reservationExpiresAt !== null &&
        order.reservationExpiresAt > new Date();

    if (!reservationIsActive || payment.status === "FAILED") {
        throw new CheckoutError(
            "This checkout attempt has expired. Please start checkout again.",
            409,
        );
    }

    return {
        orderId: order.id,
        orderNumber: order.orderNumber,
        paymentId: payment.id,
        amountInPaise: toAmountInPaise(payment.amount),
        currency: payment.currency,
    };
}

export async function createCheckout(
    identity: CartIdentity,
    requestBody: unknown,
    requestKey: string,
) {
    const parsedRequest = checkoutRequestSchema.safeParse(requestBody);

    if (!parsedRequest.success) {
        throw new CheckoutError(
            parsedRequest.error.issues[0]?.message ??
            "Please check your checkout details.",
            422,
        );
    }

    const parsedKey =
        checkoutIdempotencyKeySchema.safeParse(requestKey);

    if (!parsedKey.success) {
        throw new CheckoutError(
            "A valid checkout request key is required.",
            400,
        );
    }

    const input = parsedRequest.data;

    const paymentIdempotencyKey =
        createPaymentIdempotencyKey(identity, parsedKey.data);

    const existing = await findExistingCheckout(
        paymentIdempotencyKey,
    );

    if (existing) {
        return existingCheckoutResult(existing);
    }

    try {
        return await prisma.$transaction(
            async (tx) => {
                // A retry may have reached the transaction after the
                // first request committed.
                const existingPayment = await tx.payment.findUnique({
                    where: {
                        idempotencyKey: paymentIdempotencyKey,
                    },
                    include: {
                        order: true,
                    },
                });

                if (existingPayment) {
                    return existingCheckoutResult(existingPayment);
                }

                const cart = await tx.cart.findUnique({
                    where:
                        identity.type === "user"
                            ? { userId: identity.userId }
                            : {
                                guestTokenHash:
                                    identity.guestTokenHash,
                            },
                    include: {
                        items: {
                            orderBy: {
                                createdAt: "asc",
                            },
                            include: {
                                variant: {
                                    include: {
                                        product: {
                                            include: {
                                                images: {
                                                    orderBy: [
                                                        { isPrimary: "desc" },
                                                        { sortOrder: "asc" },
                                                    ],
                                                },
                                            },
                                        },
                                        size: true,
                                        color: true,
                                        inventory: true,
                                        images: {
                                            orderBy: [
                                                { isPrimary: "desc" },
                                                { sortOrder: "asc" },
                                            ],
                                        },
                                    },
                                },
                            },
                        },
                    },
                });

                if (!cart) {
                    throw new CheckoutError(
                        "Your cart is empty.",
                        404,
                    );
                }

                if (
                    cart.expiresAt &&
                    cart.expiresAt <= new Date()
                ) {
                    throw new CheckoutError(
                        "Your cart has expired. Please refresh your cart.",
                        409,
                    );
                }

                if (cart.items.length === 0) {
                    throw new CheckoutError(
                        "Your cart is empty.",
                        400,
                    );
                }

                const currencies = new Set(
                    cart.items.map(
                        (item) => item.variant.currency.trim(),
                    ),
                );

                if (
                    currencies.size !== 1 ||
                    !currencies.has("INR")
                ) {
                    throw new CheckoutError(
                        "Your cart contains an unsupported currency.",
                        409,
                    );
                }

                const orderItems = cart.items.map((item) => {
                    const variant = item.variant;
                    const product = variant.product;
                    const inventory = variant.inventory;

                    if (
                        product.status !== ProductStatus.ACTIVE ||
                        !variant.isActive
                    ) {
                        throw new CheckoutError(
                            `${product.name} is no longer available.`,
                            409,
                        );
                    }

                    if (
                        !inventory ||
                        item.quantity <= 0 ||
                        inventory.quantity -
                        inventory.reservedQuantity <
                        item.quantity
                    ) {
                        throw new CheckoutError(
                            `${product.name} does not have enough stock.`,
                            409,
                        );
                    }

                    const image =
                        variant.images[0] ??
                        product.images[0] ??
                        null;

                    const variantLabel = [
                        variant.size?.name,
                        variant.color?.name,
                    ]
                        .filter(Boolean)
                        .join(" / ");

                    const lineTotal = variant.price.mul(
                        item.quantity,
                    );

                    return {
                        variantId: variant.id,
                        quantity: item.quantity,
                        productId: product.id,
                        productName: product.name,
                        productSlug: product.slug,
                        sku: variant.sku,
                        variantLabel: variantLabel || null,
                        sizeName: variant.size?.name ?? null,
                        colorName: variant.color?.name ?? null,
                        imageUrl: image?.url ?? null,
                        unitPrice: variant.price,
                        compareAtPrice:
                            variant.compareAtPrice,
                        lineTotal,
                    };
                });

                const subtotal = orderItems.reduce(
                    (total, item) =>
                        total.add(item.lineTotal),
                    new Prisma.Decimal(0),
                );

                // Temporary policy: shipping and tax are zero until
                // the store's shipping/tax rules are defined.
                const shippingAmount = new Prisma.Decimal(0);
                const discountAmount = new Prisma.Decimal(0);
                const taxAmount = new Prisma.Decimal(0);

                const totalAmount = subtotal
                    .add(shippingAmount)
                    .add(taxAmount)
                    .sub(discountAmount);

                const amountInPaise =
                    toAmountInPaise(totalAmount);

                const reservationExpiresAt =
                    getReservationExpiry();

                // This database operation is conditional and atomic.
                // Any failure rolls back the entire checkout transaction.
                await reserveInventory(
                    tx,
                    orderItems.map((item) => ({
                        variantId: item.variantId,
                        quantity: item.quantity,
                    })),
                );

                const order = await tx.order.create({
                    data: {
                        orderNumber: createOrderNumber(),

                        userId:
                            identity.type === "user"
                                ? identity.userId
                                : null,

                        guestName: input.address.fullName,
                        guestEmail: input.email,
                        guestPhone: input.address.phone,

                        status: "PENDING_PAYMENT",
                        currency: "INR",

                        subtotal,
                        shippingAmount,
                        discountAmount,
                        taxAmount,
                        totalAmount,

                        stockReservedAt: new Date(),
                        reservationExpiresAt,

                        items: {
                            create: orderItems.map((item) => ({
                                productId: item.productId,
                                variantId: item.variantId,
                                productName: item.productName,
                                productSlug: item.productSlug,
                                sku: item.sku,
                                variantLabel: item.variantLabel,
                                sizeName: item.sizeName,
                                colorName: item.colorName,
                                imageUrl: item.imageUrl,
                                quantity: item.quantity,
                                unitPrice: item.unitPrice,
                                compareAtPrice:
                                    item.compareAtPrice,
                                lineTotal: item.lineTotal,
                            })),
                        },

                        address: {
                            create: {
                                fullName: input.address.fullName,
                                phone: input.address.phone,
                                alternatePhone: toOptionalString(
                                    input.address.alternatePhone,
                                ),
                                addressLine1:
                                    input.address.addressLine1,
                                addressLine2: toOptionalString(
                                    input.address.addressLine2,
                                ),
                                landmark: toOptionalString(
                                    input.address.landmark,
                                ),
                                city: input.address.city,
                                state: input.address.state,
                                postalCode:
                                    input.address.postalCode,
                                countryCode: "IN",
                            },
                        },

                        payments: {
                            create: {
                                provider: "RAZORPAY",
                                status: "CREATED",
                                amount: totalAmount,
                                currency: "INR",
                                idempotencyKey:
                                    paymentIdempotencyKey,
                            },
                        },

                        statusHistory: {
                            create: {
                                toStatus: "PENDING_PAYMENT",
                                note: "Order created; inventory reserved pending payment.",
                            },
                        },
                    },
                    include: {
                        payments: {
                            where: {
                                idempotencyKey:
                                    paymentIdempotencyKey,
                            },
                            take: 1,
                        },
                    },
                });

                const payment = order.payments[0];

                if (!payment) {
                    throw new CheckoutError(
                        "Unable to initialize payment.",
                        500,
                    );
                }

                return {
                    orderId: order.id,
                    orderNumber: order.orderNumber,
                    paymentId: payment.id,
                    amountInPaise,
                    currency: "INR",
                };
            },
            {
                isolationLevel:
                    Prisma.TransactionIsolationLevel.Serializable,
                maxWait: 5000,
                timeout: 15000,
            },
        );
    } catch (error) {
        // A concurrent retry may win the unique idempotency-key race.
        if (
            error instanceof
            Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            const existingPayment = await findExistingCheckout(
                paymentIdempotencyKey,
            );

            if (existingPayment) {
                return existingCheckoutResult(existingPayment);
            }
        }

        throw error;
    }
}
