import "server-only";

import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { CartIdentity } from "@/lib/store/cart/cart-types";

const CART_EXPIRY_DAYS = 30;

export class CartError extends Error {
    constructor(
        message: string,
        public status: number = 400,
    ) {
        super(message);
        this.name = "CartError";
    }
}

const cartInclude = {
    items: {
        orderBy: {
            createdAt: "asc" as const,
        },
        include: {
            variant: {
                include: {
                    product: {
                        include: {
                            images: {
                                orderBy: [
                                    { isPrimary: "desc" as const },
                                    { sortOrder: "asc" as const },
                                ],
                            },
                        },
                    },
                    size: true,
                    color: true,
                    inventory: true,
                    images: {
                        orderBy: [
                            { isPrimary: "desc" as const },
                            { sortOrder: "asc" as const },
                        ],
                    },
                },
            },
        },
    },
};

type CartWithItems = Prisma.CartGetPayload<{
    include: typeof cartInclude;
}>;

function expiryDate() {
    const date = new Date();
    date.setDate(date.getDate() + CART_EXPIRY_DAYS);
    return date;
}

async function findCart(identity: CartIdentity) {
    if (identity.type === "user") {
        return prisma.cart.findUnique({
            where: { userId: identity.userId },
        });
    }

    return prisma.cart.findUnique({
        where: { guestTokenHash: identity.guestTokenHash },
    });
}

async function ensureCart(identity: CartIdentity) {
    let cart = await findCart(identity);

    if (cart?.expiresAt && cart.expiresAt <= new Date()) {
        await prisma.cart.delete({
            where: { id: cart.id },
        });
        cart = null;
    }

    if (cart) {
        if (identity.type === "guest") {
            await prisma.cart.update({
                where: { id: cart.id },
                data: { expiresAt: expiryDate() },
            });
        }

        return cart;
    }

    try {
        return await prisma.cart.create({
            data:
                identity.type === "user"
                    ? {
                        userId: identity.userId,
                        expiresAt: null,
                    }
                    : {
                        guestTokenHash: identity.guestTokenHash,
                        expiresAt: expiryDate(),
                    },
        });
    } catch (error) {
        // Another simultaneous request may have created the same cart.
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            const existingCart = await findCart(identity);
            if (existingCart) return existingCart;
        }

        throw error;
    }
}

async function getCartWithItems(cartId: string): Promise<CartWithItems> {
    const cart = await prisma.cart.findUnique({
        where: { id: cartId },
        include: cartInclude,
    });

    if (!cart) {
        throw new CartError("Cart could not be found.", 404);
    }

    return cart;
}

function serializeCart(cart: CartWithItems) {
    const items = cart.items.map((item) => {
        const variant = item.variant;
        const product = variant.product;
        const availableStock = Math.max(
            0,
            (variant.inventory?.quantity ?? 0) -
            (variant.inventory?.reservedQuantity ?? 0),
        );

        const image =
            variant.images[0] ??
            product.images[0] ??
            null;

        return {
            id: item.id,
            variantId: variant.id,
            quantity: item.quantity,
            availableStock,
            isAvailable:
                product.status === "ACTIVE" &&
                variant.isActive &&
                availableStock > 0,
            product: {
                id: product.id,
                name: product.name,
                slug: product.slug,
            },
            variant: {
                id: variant.id,
                sku: variant.sku,
                price: variant.price.toString(),
                compareAtPrice: variant.compareAtPrice?.toString() ?? null,
                currency: variant.currency,
                size: variant.size
                    ? {
                        id: variant.size.id,
                        name: variant.size.name,
                        code: variant.size.code,
                    }
                    : null,
                color: variant.color
                    ? {
                        id: variant.color.id,
                        name: variant.color.name,
                        hexCode: variant.color.hexCode,
                    }
                    : null,
            },
            image: image?.url ?? null,
            imageAlt: image?.altText ?? product.name,
            lineTotal: (
                Number(variant.price) * item.quantity
            ).toFixed(2),
        };
    });

    const subtotal = items.reduce(
        (total, item) => total + Number(item.lineTotal),
        0,
    );

    return {
        id: cart.id,
        items,
        itemCount: items.reduce((total, item) => total + item.quantity, 0),
        subtotal: subtotal.toFixed(2),
        currency: items[0]?.variant.currency ?? "INR",
        updatedAt: cart.updatedAt,
    };
}

export async function getCart(identity: CartIdentity) {
    const cart = await ensureCart(identity);
    const fullCart = await getCartWithItems(cart.id);

    return serializeCart(fullCart);
}

export async function addCartItem(
    identity: CartIdentity,
    variantId: string,
    quantity: number,
) {
    const cart = await ensureCart(identity);

    await prisma.$transaction(async (tx) => {
        const variant = await tx.productVariant.findFirst({
            where: {
                id: variantId,
                isActive: true,
                product: {
                    status: "ACTIVE",
                },
            },
            include: {
                inventory: true,
            },
        });

        if (!variant) {
            throw new CartError("This product option is no longer available.", 404);
        }

        const availableStock = Math.max(
            0,
            (variant.inventory?.quantity ?? 0) -
            (variant.inventory?.reservedQuantity ?? 0),
        );

        const existingItem = await tx.cartItem.findUnique({
            where: {
                cartId_variantId: {
                    cartId: cart.id,
                    variantId,
                },
            },
        });

        const nextQuantity = (existingItem?.quantity ?? 0) + quantity;

        if (availableStock < nextQuantity) {
            throw new CartError(
                availableStock === 0
                    ? "This option is currently out of stock."
                    : `Only ${availableStock} item(s) are currently available.`,
                409,
            );
        }

        await tx.cartItem.upsert({
            where: {
                cartId_variantId: {
                    cartId: cart.id,
                    variantId,
                },
            },
            create: {
                cartId: cart.id,
                variantId,
                quantity,
            },
            update: {
                quantity: nextQuantity,
            },
        });

        if (identity.type === "guest") {
            await tx.cart.update({
                where: { id: cart.id },
                data: { expiresAt: expiryDate() },
            });
        }
    });

    return getCart(identity);
}

export async function updateCartItem(
    identity: CartIdentity,
    itemId: string,
    quantity: number,
) {
    const cart = await ensureCart(identity);

    await prisma.$transaction(async (tx) => {
        const item = await tx.cartItem.findFirst({
            where: {
                id: itemId,
                cartId: cart.id,
            },
            include: {
                variant: {
                    include: {
                        inventory: true,
                        product: true,
                    },
                },
            },
        });

        if (!item) {
            throw new CartError("Cart item not found.", 404);
        }

        if (
            !item.variant.isActive ||
            item.variant.product.status !== "ACTIVE"
        ) {
            throw new CartError("This product option is no longer available.", 409);
        }

        const availableStock = Math.max(
            0,
            (item.variant.inventory?.quantity ?? 0) -
            (item.variant.inventory?.reservedQuantity ?? 0),
        );

        if (quantity > availableStock) {
            throw new CartError(
                availableStock === 0
                    ? "This option is currently out of stock."
                    : `Only ${availableStock} item(s) are currently available.`,
                409,
            );
        }

        await tx.cartItem.update({
            where: { id: item.id },
            data: { quantity },
        });

        if (identity.type === "guest") {
            await tx.cart.update({
                where: { id: cart.id },
                data: { expiresAt: expiryDate() },
            });
        }
    });

    return getCart(identity);
}

export async function removeCartItem(
    identity: CartIdentity,
    itemId: string,
) {
    const cart = await ensureCart(identity);

    const result = await prisma.cartItem.deleteMany({
        where: {
            id: itemId,
            cartId: cart.id,
        },
    });

    if (result.count === 0) {
        throw new CartError("Cart item not found.", 404);
    }

    return getCart(identity);
}

export async function clearCart(identity: CartIdentity) {
    const cart = await ensureCart(identity);

    await prisma.cartItem.deleteMany({
        where: { cartId: cart.id },
    });

    return getCart(identity);
}

export async function mergeGuestCart(
    userId: string,
    guestTokenHash: string,
) {
    const guestCart = await prisma.cart.findUnique({
        where: { guestTokenHash },
        include: {
            items: true,
        },
    });

    const userCart = await ensureCart({
        type: "user",
        userId,
    });

    if (!guestCart) {
        return getCart({
            type: "user",
            userId,
        });
    }

    if (guestCart.id === userCart.id) {
        return getCart({ type: "user", userId });
    }

    await prisma.$transaction(async (tx) => {
        for (const guestItem of guestCart.items) {
            const variant = await tx.productVariant.findFirst({
                where: {
                    id: guestItem.variantId,
                    isActive: true,
                    product: {
                        status: "ACTIVE",
                    },
                },
                include: {
                    inventory: true,
                },
            });

            if (!variant) continue;

            const availableStock = Math.max(
                0,
                (variant.inventory?.quantity ?? 0) -
                (variant.inventory?.reservedQuantity ?? 0),
            );

            if (availableStock === 0) continue;

            const existing = await tx.cartItem.findUnique({
                where: {
                    cartId_variantId: {
                        cartId: userCart.id,
                        variantId: guestItem.variantId,
                    },
                },
            });

            const mergedQuantity = Math.min(
                availableStock,
                (existing?.quantity ?? 0) + guestItem.quantity,
            );

            if (mergedQuantity <= 0) continue;

            await tx.cartItem.upsert({
                where: {
                    cartId_variantId: {
                        cartId: userCart.id,
                        variantId: guestItem.variantId,
                    },
                },
                create: {
                    cartId: userCart.id,
                    variantId: guestItem.variantId,
                    quantity: mergedQuantity,
                },
                update: {
                    quantity: mergedQuantity,
                },
            });
        }

        await tx.cart.delete({
            where: { id: guestCart.id },
        });
    });

    return getCart({
        type: "user",
        userId,
    });
}