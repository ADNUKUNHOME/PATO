"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

import { authClient } from "@/lib/auth-client";

type CartImage = string | null;

export type CartItem = {
    id: string;
    variantId: string;
    quantity: number;
    availableStock: number;
    isAvailable: boolean;
    product: {
        id: string;
        name: string;
        slug: string;
    };
    variant: {
        id: string;
        sku: string;
        price: string;
        compareAtPrice: string | null;
        currency: string;
        size: {
            id: string;
            name: string;
            code: string;
        } | null;

        color: {
            id: string;
            name: string;
            hexCode: string | null;
        } | null;
    };
    image: CartImage;
    imageAlt: string | null;
    lineTotal: string;
};

export type Cart = {
    id: string;
    items: CartItem[];
    itemCount: number;
    subtotal: string;
    currency: string;
    updatedAt: string;
};

type ApiResponse<T> = {
    success: boolean;
    message?: string;
    data?: T;
};

type CartContextValue = {
    cart: Cart | null;
    items: CartItem[];
    itemCount: number;
    subtotal: string;
    currency: string;
    isLoading: boolean;
    isMutating: boolean;
    error: string | null;
    refreshCart: () => Promise<void>;
    addItem: (variantId: string, quantity?: number) => Promise<void>;
    updateItem: (itemId: string, quantity: number) => Promise<void>;
    removeItem: (itemId: string) => Promise<void>;
    clearCart: () => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

async function readCartResponse(response: Response): Promise<Cart> {
    const result = (await response.json()) as ApiResponse<Cart>;

    if (!response.ok || !result.success || !result.data) {
        throw new Error(
            result.message ?? "Unable to update your bag. Please try again."
        );
    }

    return result.data;
}

export function CartProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const { data: session, isPending: isSessionPending } =
        authClient.useSession();

    const userId = session?.user?.id ?? null;

    const [cart, setCart] = useState<Cart | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isMutating, setIsMutating] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const refreshCart = useCallback(async () => {
        const response = await fetch("/api/store/cart", {
            method: "GET",
            cache: "no-store",
        });

        const nextCart = await readCartResponse(response);
        setCart(nextCart);
        setError(null);
    }, []);

    // Load the guest cart, or merge it into the signed-in user's cart.
    useEffect(() => {
        if (isSessionPending) return;

        let cancelled = false;

        async function initialiseCart() {
            setIsLoading(true);
            setError(null);

            try {
                const response = userId
                    ? await fetch("/api/store/cart/merge", {
                        method: "POST",
                    })
                    : await fetch("/api/store/cart", {
                        method: "GET",
                        cache: "no-store",
                    });

                const nextCart = await readCartResponse(response);

                if (!cancelled) {
                    setCart(nextCart);
                }
            } catch (cause) {
                if (!cancelled) {
                    setError(
                        cause instanceof Error
                            ? cause.message
                            : "Unable to load your bag."
                    );
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        }

        void initialiseCart();

        return () => {
            cancelled = true;
        };
    }, [isSessionPending, userId]);

    const mutateCart = useCallback(
        async (url: string, init: RequestInit) => {
            setIsMutating(true);
            setError(null);

            try {
                const response = await fetch(url, {
                    ...init,
                    headers: {
                        "Content-Type": "application/json",
                        ...init.headers,
                    },
                });

                const nextCart = await readCartResponse(response);
                setCart(nextCart);
            } catch (cause) {
                const message =
                    cause instanceof Error
                        ? cause.message
                        : "Unable to update your bag. Please try again.";

                setError(message);
                throw new Error(message);
            } finally {
                setIsMutating(false);
            }
        },
        []
    );

    const addItem = useCallback(
        async (variantId: string, quantity = 1) => {
            await mutateCart("/api/store/cart/items", {
                method: "POST",
                body: JSON.stringify({ variantId, quantity }),
            });
        },
        [mutateCart]
    );

    const updateItem = useCallback(
        async (itemId: string, quantity: number) => {
            await mutateCart(
                `/api/store/cart/items/${encodeURIComponent(itemId)}`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ quantity }),
                }
            );
        },
        [mutateCart]
    );

    const removeItem = useCallback(
        async (itemId: string) => {
            await mutateCart(
                `/api/store/cart/items/${encodeURIComponent(itemId)}`,
                { method: "DELETE" }
            );
        },
        [mutateCart]
    );

    const clearCart = useCallback(async () => {
        await mutateCart("/api/store/cart", { method: "DELETE" });
    }, [mutateCart]);

    const value = useMemo<CartContextValue>(
        () => ({
            cart,
            items: cart?.items ?? [],
            itemCount: cart?.itemCount ?? 0,
            subtotal: cart?.subtotal ?? "0",
            currency: cart?.currency ?? "INR",
            isLoading,
            isMutating,
            error,
            refreshCart,
            addItem,
            updateItem,
            removeItem,
            clearCart,
        }),
        [
            cart,
            isLoading,
            isMutating,
            error,
            refreshCart,
            addItem,
            updateItem,
            removeItem,
            clearCart,
        ]
    );

    return (
        <CartContext.Provider value={value}>
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    const context = useContext(CartContext);

    if (!context) {
        throw new Error("useCart must be used inside CartProvider.");
    }

    return context;
}