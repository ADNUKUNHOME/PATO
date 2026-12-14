"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import {
    ArrowDownRight,
    ArrowLeft,
    ArrowRight,
    Minus,
    Plus,
    ShoppingBag,
    Trash2,
} from "lucide-react";

import {
    useCart,
    type CartItem,
} from "@/app/components/store/cart/cart-provider";


const editorial = Cormorant_Garamond({
    subsets: ["latin"],
    weight: ["400", "500", "600"],
    variable: "--font-brand-editorial",
});

const sans = Manrope({
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
    variable: "--font-brand-sans",
});

const fontVars = `${editorial.variable} ${sans.variable}`;


function formatPrice(amount: string | number, currency = "INR") {
    const value = Number(amount);

    if (!Number.isFinite(value)) return "—";

    try {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency,
            maximumFractionDigits: 2,
        }).format(value);
    } catch {
        return `${currency} ${value.toFixed(2)}`;
    }
}

function DotTexture({
    color = "#041005",
    opacity = "opacity-[0.16]",
}: {
    color?: string;
    opacity?: string;
}) {
    return (
        <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 -z-10 ${opacity}`}
            style={{
                backgroundImage: `radial-gradient(${color} 0.5px, transparent 0.5px)`,
                backgroundSize: "7px 7px",
            }}
        />
    );
}

function CartProductImage({ item }: { item: CartItem }) {
    const [imageFailed, setImageFailed] = useState(false);

    return (
        <Link
            href={`/products/${item.product.slug}`}
            aria-label={`View ${item.product.name}`}
            className="group relative block aspect-3/4 w-full overflow-hidden bg-[#041005]/10"
        >
            {item.image && !imageFailed ? (
                <Image
                    src={item.image}
                    alt={item.imageAlt ?? item.product.name}
                    fill
                    sizes="(max-width: 640px) 42vw, (max-width: 1024px) 30vw, 220px"
                    unoptimized
                    onError={() => setImageFailed(true)}
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                />
            ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#041005]/10 text-[#041005]/55">
                    <ShoppingBag size={26} strokeWidth={1} />
                    <span className="text-[9px] uppercase tracking-[0.2em]">
                        Image unavailable
                    </span>
                </div>
            )}

            <span className="absolute bottom-3 left-3 bg-[#DBD3AD]/90 px-2.5 py-1 text-[8px] font-semibold uppercase tracking-[0.18em] text-[#041005] backdrop-blur-sm">
                PATO / EDIT
            </span>
        </Link>
    );
}

function CartProductItem({
    item,
    currency,
    isMutating,
    onUpdate,
    onRemove,
}: {
    item: CartItem;
    currency: string;
    isMutating: boolean;
    onUpdate: (itemId: string, quantity: number) => Promise<void>;
    onRemove: (itemId: string) => Promise<void>;
}) {
    const maximumQuantity = Math.min(item.availableStock, 20);
    const quantityExceedsStock = item.quantity > item.availableStock;

    async function changeQuantity(quantity: number) {
        try {
            await onUpdate(item.id, quantity);
        } catch {
            // The provider exposes the API error in the cart page.
        }
    }

    async function removeItem() {
        try {
            await onRemove(item.id);
        } catch {
            // The provider exposes the API error in the cart page.
        }
    }

    return (
        <article className="group grid grid-cols-[minmax(112px,0.72fr)_minmax(0,1.28fr)] gap-4 border-b border-[#041005]/20 py-6 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-7 sm:py-8 lg:grid-cols-[200px_minmax(0,1fr)]">
            <CartProductImage item={item} />

            <div className="flex min-w-0 flex-col py-1 sm:py-2">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-[9px] uppercase tracking-[0.2em] text-[#041005]/55">
                            {item.variant.sku}
                        </p>

                        <Link
                            href={`/products/${item.product.slug}`}
                            className="mt-2 block font-(family-name:--font-brand-editorial) text-xl font-medium leading-snug tracking-tight text-[#041005] transition-colors hover:text-[#68734B] sm:text-3xl"
                        >
                            {item.product.name}
                        </Link>
                    </div>

                    <button
                        type="button"
                        onClick={() => void removeItem()}
                        disabled={isMutating}
                        aria-label={`Remove ${item.product.name}`}
                        className="flex size-8 shrink-0 items-center justify-center text-[#041005]/55 transition-colors hover:bg-[#041005]/10 hover:text-[#8B3A2B] disabled:opacity-40 sm:size-9"
                    >
                        <Trash2 size={15} strokeWidth={1.4} />
                    </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-[10px] uppercase tracking-[0.12em] text-[#041005]/60 sm:mt-4">
                    {item.variant.size && (
                        <span>
                            Size{" "}
                            <span className="font-semibold text-[#041005]">
                                {item.variant.size.name}
                            </span>
                        </span>
                    )}

                    {item.variant.color && (
                        <span className="inline-flex items-center gap-1.5">
                            <span>Colour</span>
                            {item.variant.color.hexCode && (
                                <span
                                    className="size-3 rounded-full border border-[#041005]/20"
                                    style={{
                                        backgroundColor: item.variant.color.hexCode,
                                    }}
                                />
                            )}
                            <span className="font-semibold text-[#041005]">
                                {item.variant.color.name}
                            </span>
                        </span>
                    )}
                </div>

                <div className="mt-3 text-xs text-[#041005]/70">
                    {formatPrice(item.variant.price, currency)}{" "}
                    <span className="text-[10px] text-[#041005]/55">/ piece</span>
                </div>

                {!item.isAvailable && (
                    <p className="mt-3 border-l-2 border-[#8B3A2B] pl-2 text-[11px] leading-5 text-[#8B3A2B]">
                        This piece is currently unavailable. Remove it to continue.
                    </p>
                )}

                {item.isAvailable && quantityExceedsStock && (
                    <p className="mt-3 border-l-2 border-[#8A5A1F] pl-2 text-[11px] leading-5 text-[#8A5A1F]">
                        Only {item.availableStock} currently available. Please adjust your quantity.
                    </p>
                )}

                <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5 sm:pt-7">
                    <div>
                        <p className="mb-2 text-[8px] uppercase tracking-[0.18em] text-[#041005]/55">
                            Quantity
                        </p>

                        <div className="inline-flex h-9 items-center border border-[#041005]/30">
                            <button
                                type="button"
                                onClick={() => void changeQuantity(item.quantity - 1)}
                                disabled={
                                    isMutating ||
                                    !item.isAvailable ||
                                    item.quantity <= 1
                                }
                                aria-label="Decrease quantity"
                                className="flex size-9 items-center justify-center text-[#041005] transition-colors hover:bg-[#041005]/10 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                <Minus size={12} />
                            </button>

                            <span className="min-w-8 text-center text-xs font-semibold tabular-nums text-[#041005]">
                                {item.quantity}
                            </span>

                            <button
                                type="button"
                                onClick={() => void changeQuantity(item.quantity + 1)}
                                disabled={
                                    isMutating ||
                                    !item.isAvailable ||
                                    item.quantity >= maximumQuantity
                                }
                                aria-label="Increase quantity"
                                className="flex size-9 items-center justify-center text-[#041005] transition-colors hover:bg-[#041005]/10 disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                <Plus size={12} />
                            </button>
                        </div>
                    </div>

                    <div className="text-right">
                        <p className="mb-1 text-[8px] uppercase tracking-[0.18em] text-[#041005]/55">
                            Line total
                        </p>
                        <p className="font-(family-name:--font-brand-editorial) text-2xl font-medium tabular-nums text-[#041005] sm:text-3xl">
                            {formatPrice(item.lineTotal, currency)}
                        </p>
                    </div>
                </div>
            </div>
        </article>
    );
}

function CartEmpty() {
    return (
        <main
            className={`${fontVars} relative isolate bg-[#DBD3AD] font-(family-name:--font-brand-sans) text-[#041005]`}
        >
            <section className="relative flex min-h-162.5 items-center justify-center overflow-hidden bg-[#041005] px-6 py-24 text-center text-[#DBD3AD]">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-[0.08]"
                    style={{
                        backgroundImage:
                            "radial-gradient(#DBD3AD 0.5px, transparent 0.5px)",
                        backgroundSize: "7px 7px",
                    }}
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-24 top-1/2 h-105 w-105 -translate-y-1/2 rounded-full border border-[#DBD3AD]/10 sm:h-150 sm:w-150"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-12 top-1/2 h-75 w-75 -translate-y-1/2 rounded-full border border-[#DBD3AD]/10 sm:h-112.5 sm:w-112.5"
                />

                <div className="relative z-10 max-w-xl">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-[#A5A47A]">
                        PATO / Your personal edit
                    </p>

                    <div className="mx-auto mt-9 flex size-16 items-center justify-center rounded-full border border-[#DBD3AD]/25">
                        <ShoppingBag size={25} strokeWidth={1} />
                    </div>

                    <h1 className="mt-8 font-(family-name:--font-brand-editorial) text-5xl font-normal leading-[0.95] tracking-[-0.04em] sm:text-7xl">
                        Space for
                        <br />
                        something{" "}
                        <span className="italic text-[#A5A47A]">good.</span>
                    </h1>

                    <p className="mx-auto mt-6 max-w-sm text-[12px] leading-[1.9] text-[#DBD3AD]/70 sm:text-sm">
                        Your bag is currently taking a little pause.
                        Explore the collection and find something that feels like you.
                    </p>

                    <Link
                        href="/collections/all"
                        className="mt-9 inline-flex min-h-13 items-center gap-4 bg-[#DBD3AD] px-7 text-[9px] font-bold uppercase tracking-[0.2em] text-[#041005] transition-colors hover:bg-[#A5A47A]"
                    >
                        Discover the collection
                        <ArrowRight size={15} />
                    </Link>

                    <p className="mt-16 font-(family-name:--font-brand-editorial) text-base italic text-[#A5A47A]/80">
                        Everyday fashion. A different perspective.
                    </p>
                </div>
            </section>
        </main>
    );
}

function CartSummary({
    itemCount,
    subtotal,
    currency,
    canCheckout,
}: {
    itemCount: number;
    subtotal: string;
    currency: string;
    canCheckout: boolean;
}) {
    return (
        <aside className="relative overflow-hidden bg-[#041005] p-6 text-[#DBD3AD] sm:p-8 lg:sticky lg:top-28">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full border border-[#DBD3AD]/10"
            />

            <div className="relative">
                <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-[#A5A47A]">
                    A good choice
                </p>

                <h2 className="mt-4 font-(family-name:--font-brand-editorial) text-4xl font-normal leading-tight tracking-tight">
                    The details.
                </h2>

                <p className="mt-2 text-[11px] leading-[1.9] text-[#DBD3AD]/60">
                    A little overview before your next step.
                </p>

                <div className="my-7 border-t border-[#DBD3AD]/20" />

                <div className="flex items-center justify-between gap-4 text-xs">
                    <span className="text-[#DBD3AD]/60">Your selection</span>
                    <span className="tabular-nums text-[#DBD3AD]">
                        {itemCount} {itemCount === 1 ? "piece" : "pieces"}
                    </span>
                </div>

                <div className="mt-5 flex items-center justify-between gap-4 text-xs">
                    <span className="text-[#DBD3AD]/60">Subtotal</span>
                    <span className="tabular-nums text-[#DBD3AD]">
                        {formatPrice(subtotal, currency)}
                    </span>
                </div>

                <div className="mt-5 flex items-center justify-between gap-4 text-xs">
                    <span className="text-[#DBD3AD]/60">Shipping</span>
                    <span className="text-right text-[10px] text-[#DBD3AD]/50">
                        Calculated at checkout
                    </span>
                </div>

                <div className="mt-5 flex items-center justify-between gap-4 text-xs">
                    <span className="text-[#DBD3AD]/60">Taxes</span>
                    <span className="text-right text-[10px] text-[#DBD3AD]/50">
                        Calculated at checkout
                    </span>
                </div>

                <div className="my-7 border-t border-[#DBD3AD]/20" />

                <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-[#A5A47A]">
                    Estimated total
                </p>

                <p className="mt-2 font-(family-name:--font-brand-editorial) text-4xl font-normal tabular-nums">
                    {formatPrice(subtotal, currency)}
                </p>

                {canCheckout ? (
                    <Link
                        href="/checkout"
                        className="mt-7 flex min-h-14 w-full items-center justify-between gap-3 bg-[#DBD3AD] px-5 text-[9px] font-bold uppercase tracking-[0.16em] text-[#041005] transition-colors hover:bg-[#A5A47A]"
                    >
                        <span>Continue to checkout</span>
                        <ArrowRight size={15} />
                    </Link>
                ) : (
                    <button
                        type="button"
                        disabled
                        className="mt-7 flex min-h-14 w-full cursor-not-allowed items-center justify-between gap-3 bg-[#DBD3AD] px-5 text-[9px] font-bold uppercase tracking-[0.16em] text-[#041005] opacity-60"
                    >
                        <span>Review your selection</span>
                        <ArrowRight size={15} />
                    </button>
                )}

                <p className="mt-4 text-center text-[10px] leading-5 text-[#DBD3AD]/50">
                    Shipping and final taxes will be confirmed at checkout.
                </p>
            </div>
        </aside>
    );
}

export default function CartPage() {
    const {
        items,
        itemCount,
        subtotal,
        currency,
        isLoading,
        isMutating,
        error,
        refreshCart,
        updateItem,
        removeItem,
    } = useCart();

    if (isLoading) {
        return (
            <main
                className={`${fontVars} relative isolate min-h-[70vh] bg-[#DBD3AD] px-5 py-20 font-(family-name:--font-brand-sans)`}
            >
                <DotTexture />

                <div className="mx-auto max-w-7xl">
                    <div className="h-3 w-24 animate-pulse bg-[#041005]/15" />
                    <div className="mt-8 h-16 max-w-md animate-pulse bg-[#041005]/15" />
                    <div className="mt-14 grid gap-8 lg:grid-cols-[1fr_360px]">
                        <div className="space-y-8">
                            {[1, 2].map((item) => (
                                <div
                                    key={item}
                                    className="grid grid-cols-[150px_1fr] gap-6 border-b border-[#041005]/20 pb-8"
                                >
                                    <div className="aspect-3/4 animate-pulse bg-[#041005]/10" />
                                    <div className="space-y-5 pt-3">
                                        <div className="h-3 w-1/3 animate-pulse bg-[#041005]/15" />
                                        <div className="h-7 w-2/3 animate-pulse bg-[#041005]/15" />
                                        <div className="h-3 w-1/2 animate-pulse bg-[#041005]/15" />
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="h-96 animate-pulse bg-[#041005]/15" />
                    </div>
                </div>
            </main>
        );
    }

    if (items.length === 0) {
        return <CartEmpty />;
    }

    return (
        <main
            className={`${fontVars} relative isolate min-h-screen bg-[#DBD3AD] font-(family-name:--font-brand-sans) text-[#041005]`}
        >
            <DotTexture />

            {/* Editorial masthead */}
            <section className="relative overflow-hidden bg-[#041005] px-5 pb-12 pt-10 text-[#DBD3AD] sm:px-8 sm:pb-16 sm:pt-14 lg:px-12">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-[0.08]"
                    style={{
                        backgroundImage:
                            "radial-gradient(#DBD3AD 0.5px, transparent 0.5px)",
                        backgroundSize: "7px 7px",
                    }}
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-28 -top-40 size-115 rounded-full border border-[#DBD3AD]/10 sm:size-115"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-12 -top-24 size-80 rounded-full border border-[#DBD3AD]/10 sm:size-117.5"
                />

                <div className="relative mx-auto max-w-7xl">
                    <div className="flex items-center justify-between gap-4">
                        <Link
                            href="/collections/all"
                            className="inline-flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#DBD3AD]/70 transition-colors hover:text-[#A5A47A]"
                        >
                            <ArrowLeft size={13} />
                            Back to collection
                        </Link>

                        <p className="text-[9px] font-bold uppercase tracking-[0.25em] text-[#A5A47A]">
                            PATO / 001
                        </p>
                    </div>

                    <div className="mt-14 grid items-end gap-8 sm:mt-20 sm:grid-cols-[1fr_auto]">
                        <div>
                            <p className="text-[9px] font-semibold uppercase tracking-[0.3em] text-[#A5A47A]">
                                Your personal selection
                            </p>

                            <h1 className="mt-5 font-(family-name:--font-brand-editorial) text-[clamp(3.5rem,9vw,7.5rem)] font-normal leading-[0.85] tracking-[-0.055em]">
                                The
                                <br />
                                <span className="italic text-[#A5A47A]">bag.</span>
                            </h1>
                        </div>

                        <div className="flex items-end justify-between gap-8 sm:block sm:text-right">
                            <div>
                                <p className="font-(family-name:--font-brand-editorial) text-5xl font-normal tabular-nums sm:text-6xl">
                                    {String(itemCount).padStart(2, "0")}
                                </p>
                                <p className="mt-2 text-[9px] uppercase tracking-[0.2em] text-[#DBD3AD]/60">
                                    {itemCount === 1 ? "Piece selected" : "Pieces selected"}
                                </p>
                            </div>

                            <p className="max-w-40 text-right text-[10px] leading-5 text-[#DBD3AD]/50 sm:mt-7">
                                Good things are worth taking a second look at.
                            </p>
                        </div>
                    </div>

                    <div className="mt-12 flex items-center gap-3 sm:mt-16">
                        <span className="h-px w-12 bg-[#68734B]" />
                        <span className="text-[8px] font-semibold uppercase tracking-[0.24em] text-[#A5A47A]">
                            Considered choices. Everyday style.
                        </span>
                    </div>
                </div>
            </section>

            {/* Cart content */}
            <section className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14 lg:px-12 lg:pt-16">
                {error && (
                    <div
                        role="alert"
                        className="mb-8 flex flex-wrap items-center justify-between gap-3 border border-[#8B3A2B]/30 bg-[#8B3A2B]/5 px-4 py-3 text-sm text-[#8B3A2B]"
                    >
                        <span>{error}</span>
                        <button
                            type="button"
                            onClick={() => void refreshCart()}
                            className="text-[10px] font-bold uppercase tracking-[0.15em] underline underline-offset-4"
                        >
                            Try again
                        </button>
                    </div>
                )}

                <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-16">
                    <div>
                        <div className="mb-2 flex items-end justify-between gap-4 border-b border-[#041005]/25 pb-4">
                            <div>
                                <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-[#68734B]">
                                    Chapter 01
                                </p>
                                <h2 className="mt-2 font-(family-name:--font-brand-editorial) text-3xl font-normal tracking-tight text-[#041005] sm:text-4xl">
                                    Your selection
                                </h2>
                            </div>

                            <p className="text-[9px] uppercase tracking-[0.16em] text-[#041005]/55">
                                {items.length} {items.length === 1 ? "style" : "styles"}
                            </p>
                        </div>

                        {items.map((item) => (
                            <CartProductItem
                                key={item.id}
                                item={item}
                                currency={currency}
                                isMutating={isMutating}
                                onUpdate={updateItem}
                                onRemove={removeItem}
                            />
                        ))}

                        <Link
                            href="/collections/all"
                            className="group mt-7 inline-flex items-center gap-3 border-b border-[#041005] pb-2 text-[9px] font-bold uppercase tracking-[0.18em] text-[#041005] transition-colors hover:border-[#68734B] hover:text-[#68734B]"
                        >
                            <ArrowLeft
                                size={13}
                                className="transition-transform duration-300 group-hover:-translate-x-1"
                            />
                            Find something else
                        </Link>
                    </div>

                    <div>
                        <CartSummary
                            itemCount={itemCount}
                            subtotal={subtotal}
                            currency={currency}
                            canCheckout={
                                !isMutating &&
                                items.every(
                                    (item) =>
                                        item.isAvailable &&
                                        item.quantity <= item.availableStock,
                                )
                            }
                        />

                        <div className="mt-6 flex items-start gap-3 border-t border-[#041005]/25 pt-5">
                            <ArrowDownRight
                                size={17}
                                strokeWidth={1.2}
                                className="mt-0.5 shrink-0 text-[#68734B]"
                            />
                            <p className="text-[10px] leading-5 text-[#041005]/60">
                                Take your time. Your bag is saved while you explore.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Brand signature */}
            <section className="mx-auto max-w-7xl border-t border-[#041005]/25 px-5 py-10 sm:py-14">
                <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:justify-between sm:text-left">
                    <p className="font-(family-name:--font-brand-editorial) text-2xl italic tracking-tight text-[#041005] sm:text-3xl">
                        Everyday fashion. A different perspective.
                    </p>
                    <p className="text-[8px] tracking-[0.2em] text-[#041005]/50">
                        PATO®
                    </p>
                </div>
            </section>
        </main>
    );
}