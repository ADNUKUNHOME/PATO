
"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import type { StoreProductDetail } from "@/lib/store/products";

type Props = {
    product: StoreProductDetail;
};

type CartItem = {
    productId: string;
    slug: string;
    name: string;
    imageUrl: string | null;
    variantId: string;
    sku: string;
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
    unitPrice: string;
    currency: string;
    quantity: number;
};

const CART_STORAGE_KEY = "pato-cart-v1";

function formatPrice(price: string, currency: string) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
    }).format(Number(price));
}

export default function ProductDetail({ product }: Props) {
    const initialVariant =
        product.variants.find((variant) => variant.inStock) ??
        product.variants[0];

    const [selectedVariantId, setSelectedVariantId] = useState(
        initialVariant?.id ?? ""
    );
    const [quantity, setQuantity] = useState(1);
    const [activeImageIndex, setActiveImageIndex] = useState(0);

    const selectedVariant = product.variants.find(
        (variant) => variant.id === selectedVariantId
    );

    const galleryImages = useMemo(() => {
        const selectedColorId = selectedVariant?.color?.id;

        const selectedVariantImages = product.images.filter(
            (image) => image.variantId === selectedVariantId
        );

        const sameColorVariantIds = product.variants
            .filter(
                (variant) =>
                    selectedColorId &&
                    variant.color?.id === selectedColorId
            )
            .map((variant) => variant.id);

        const sameColorImages = product.images.filter(
            (image) =>
                image.variantId &&
                sameColorVariantIds.includes(image.variantId)
        );

        const productImages = product.images.filter(
            (image) => image.variantId === null
        );

        const orderedImages = [
            ...selectedVariantImages,
            ...sameColorImages,
            ...productImages,
        ];

        const uniqueImages = Array.from(
            new Map(
                orderedImages.map((image) => [image.url, image])
            ).values()
        );

        return uniqueImages.length > 0
            ? uniqueImages
            : product.images;
    }, [product.images, product.variants, selectedVariantId, selectedVariant]);

    const activeImage = galleryImages[activeImageIndex];

    const availableStock = selectedVariant?.availableStock ?? 0;
    const isInStock = availableStock > 0;

    const price = selectedVariant?.price ?? "0";
    const compareAtPrice = selectedVariant?.compareAtPrice;
    const currency = selectedVariant?.currency ?? "INR";

    const hasDiscount =
        compareAtPrice !== null &&
        compareAtPrice !== undefined &&
        Number(compareAtPrice) > Number(price);

    const discountPercentage = hasDiscount
        ? Math.round(
            ((Number(compareAtPrice) - Number(price)) /
                Number(compareAtPrice)) *
            100
        )
        : 0;

    const selectVariant = (variantId: string) => {
        setSelectedVariantId(variantId);
        setQuantity(1);
        setActiveImageIndex(0);
    };

    const selectColor = (colorId: string) => {
        const matchingVariants = product.variants.filter(
            (variant) => variant.color?.id === colorId
        );

        if (!matchingVariants.length) return;

        const currentSizeId = selectedVariant?.size?.id;

        const matchingSize = matchingVariants.find(
            (variant) => variant.size?.id === currentSizeId
        );

        const nextVariant =
            matchingSize ??
            matchingVariants.find((variant) => variant.inStock) ??
            matchingVariants[0];

        selectVariant(nextVariant.id);
    };

    const selectSize = (sizeId: string) => {
        const matchingVariant = product.variants.find(
            (variant) =>
                variant.size?.id === sizeId &&
                variant.color?.id === selectedVariant?.color?.id
        );

        if (matchingVariant) {
            selectVariant(matchingVariant.id);
        }
    };

    const addToBag = () => {
        if (!selectedVariant || !selectedVariant.inStock) {
            toast.error("This variant is currently unavailable.");
            return;
        }

        if (quantity > availableStock) {
            toast.error("The requested quantity is not available.");
            return;
        }

        const item: CartItem = {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            imageUrl: activeImage?.url ?? product.images[0]?.url ?? null,
            variantId: selectedVariant.id,
            sku: selectedVariant.sku,
            size: selectedVariant.size
                ? {
                    id: selectedVariant.size.id,
                    name: selectedVariant.size.name,
                    code: selectedVariant.size.code,
                }
                : null,
            color: selectedVariant.color
                ? {
                    id: selectedVariant.color.id,
                    name: selectedVariant.color.name,
                    hexCode: selectedVariant.color.hexCode,
                }
                : null,
            unitPrice: selectedVariant.price,
            currency: selectedVariant.currency,
            quantity,
        };

        try {
            const storedCart = localStorage.getItem(CART_STORAGE_KEY);
            const cart: CartItem[] = storedCart
                ? JSON.parse(storedCart)
                : [];

            const existingItem = cart.find(
                (cartItem) => cartItem.variantId === item.variantId
            );

            if (existingItem) {
                if (existingItem.quantity + quantity > availableStock) {
                    toast.error("You have reached the available stock limit.");
                    return;
                }

                existingItem.quantity += quantity;
                existingItem.unitPrice = item.unitPrice;
                existingItem.imageUrl = item.imageUrl;
            } else {
                cart.push(item);
            }

            localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));

            toast.success("Added to your bag.");
        } catch {
            toast.error("Unable to update your bag. Please try again.");
        }
    };

    const attributes =
        product.attributes &&
            typeof product.attributes === "object" &&
            !Array.isArray(product.attributes)
            ? Object.entries(product.attributes).filter(
                ([, value]) =>
                    typeof value === "string" ||
                    typeof value === "number" ||
                    typeof value === "boolean"
            )
            : [];

    const collectionHref =
        product.gender === "MEN"
            ? "/collections/men"
            : product.gender === "WOMEN"
                ? "/collections/women"
                : "/collections/all";

    return (
        <div className="min-h-screen bg-[#f5f2e9] text-[#182019]">
            <div className="mx-auto max-w-[1600px] px-4 pb-20 pt-5 sm:px-6 lg:px-10">
                {/* Breadcrumb */}
                <nav className="mb-6 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-[#77796e] sm:mb-10">
                    <Link
                        href="/"
                        className="transition-colors hover:text-[#182019]"
                    >
                        Home
                    </Link>
                    <span>/</span>
                    <Link
                        href={collectionHref}
                        className="transition-colors hover:text-[#182019]"
                    >
                        {product.gender ?? "Collection"}
                    </Link>
                    <span>/</span>
                    <span className="max-w-[180px] truncate text-[#182019]">
                        {product.name}
                    </span>
                </nav>

                <div className="grid grid-cols-1 gap-9 lg:grid-cols-[minmax(0,1.35fr)_minmax(360px,0.65fr)] lg:gap-16 xl:gap-24">
                    {/* Product gallery */}
                    <section className="min-w-0">
                        <div
                            className={`grid grid-cols-1 gap-3 sm:gap-4 ${galleryImages.length > 1
                                ? "sm:grid-cols-[76px_minmax(0,1fr)]"
                                : "sm:grid-cols-1"
                                }`}
                        >
                            {galleryImages.length > 1 && (
                                <div className="order-2 flex gap-2 overflow-x-auto sm:order-1 sm:flex-col">
                                    {galleryImages.map((image, index) => (
                                        <button
                                            key={image.id}
                                            type="button"
                                            onClick={() => setActiveImageIndex(index)}
                                            aria-label={`View product image ${index + 1}`}
                                            aria-pressed={activeImageIndex === index}
                                            className={`relative aspect-[4/5] w-[64px] shrink-0 overflow-hidden border transition sm:w-full ${activeImageIndex === index
                                                ? "border-[#283b29]"
                                                : "border-transparent opacity-65 hover:opacity-100"
                                                }`}
                                        >
                                            <Image
                                                src={image.url}
                                                alt={image.altText ?? product.name}
                                                fill
                                                sizes="76px"
                                                className="object-cover"
                                            />
                                        </button>
                                    ))}
                                </div>
                            )}

                            <div
                                className={`relative order-1 aspect-[4/5] overflow-hidden bg-[#e9e6dc] ${galleryImages.length > 1 ? "sm:col-start-2" : "sm:col-start-1"
                                    }`}
                            >
                                {activeImage ? (
                                    <Image
                                        key={activeImage.url}
                                        src={activeImage.url}
                                        alt={activeImage.altText ?? product.name}
                                        fill
                                        priority
                                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 65vw"
                                        className="object-cover transition-transform duration-700 hover:scale-[1.025]"
                                    />
                                ) : (
                                    <div className="flex h-full items-center justify-center text-sm text-[#77796e]">
                                        Image coming soon
                                    </div>
                                )}

                                {hasDiscount && (
                                    <span className="absolute left-4 top-4 bg-[#283b29] px-3 py-2 text-[10px] uppercase tracking-[0.15em] text-[#f5f2e9]">
                                        {discountPercentage}% off
                                    </span>
                                )}
                            </div>
                        </div>
                    </section>

                    {/* Product information */}
                    <section className="flex min-w-0 flex-col lg:sticky lg:top-28 lg:h-fit lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:pr-2">
                        <div className="mb-5">
                            <p className="mb-3 text-[10px] uppercase tracking-[0.2em] text-[#77796e]">
                                {product.category.name}
                            </p>

                            <h1 className="font-editorial text-4xl leading-[1.05] tracking-[-0.035em] sm:text-5xl xl:text-6xl">
                                {product.name}
                            </h1>

                            {product.shortDescription && (
                                <p className="mt-4 max-w-lg text-sm leading-7 text-[#686b60]">
                                    {product.shortDescription}
                                </p>
                            )}
                        </div>

                        <div className="mb-7 flex flex-wrap items-center gap-3">
                            <span className="text-xl font-medium tracking-tight">
                                {formatPrice(price, currency)}
                            </span>

                            {hasDiscount && (
                                <>
                                    <span className="text-sm text-[#88897e] line-through">
                                        {formatPrice(compareAtPrice!, currency)}
                                    </span>
                                    <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#536c4e]">
                                        Save {discountPercentage}%
                                    </span>
                                </>
                            )}
                        </div>

                        <div className="mb-7 h-px bg-[#dcd9ce]" />

                        {/* Colour selection */}
                        {product.colors.length > 0 && (
                            <div className="mb-7">
                                <div className="mb-4 flex items-center justify-between">
                                    <p className="text-[10px] uppercase tracking-[0.16em]">
                                        Colour
                                    </p>
                                    <span className="text-xs text-[#77796e]">
                                        {selectedVariant?.color?.name}
                                    </span>
                                </div>

                                <div className="flex flex-wrap gap-3">
                                    {product.colors.map((color) => {
                                        const isSelected =
                                            selectedVariant?.color?.id === color.id;

                                        return (
                                            <button
                                                key={color.id}
                                                type="button"
                                                onClick={() => selectColor(color.id)}
                                                aria-label={`Select ${color.name}`}
                                                aria-pressed={isSelected}
                                                title={color.name}
                                                className={`grid size-9 place-items-center rounded-full border transition ${isSelected
                                                    ? "border-[#283b29] ring-1 ring-[#283b29] ring-offset-2"
                                                    : "border-[#c9c7bd] hover:border-[#283b29]"
                                                    }`}
                                            >
                                                <span
                                                    className="size-6 rounded-full border border-black/10"
                                                    style={{
                                                        backgroundColor:
                                                            color.hexCode ?? "#d5d1c5",
                                                    }}
                                                />
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Size selection */}
                        {product.sizes.length > 0 && (
                            <div className="mb-7">
                                <div className="mb-4 flex items-center justify-between">
                                    <p className="text-[10px] uppercase tracking-[0.16em]">
                                        Select size
                                    </p>
                                    <span className="text-xs text-[#77796e]">
                                        {selectedVariant?.size?.name}
                                    </span>
                                </div>

                                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
                                    {product.sizes.map((size) => {
                                        const matchingVariant =
                                            product.variants.find(
                                                (variant) =>
                                                    variant.size?.id === size.id &&
                                                    variant.color?.id ===
                                                    selectedVariant?.color?.id
                                            );

                                        const isSelected =
                                            selectedVariant?.size?.id === size.id;

                                        const isAvailable =
                                            Boolean(matchingVariant?.inStock);

                                        return (
                                            <button
                                                key={size.id}
                                                type="button"
                                                disabled={!matchingVariant}
                                                onClick={() => selectSize(size.id)}
                                                aria-pressed={isSelected}
                                                className={`relative min-h-12 border text-xs transition ${isSelected
                                                    ? "border-[#283b29] bg-[#283b29] text-[#f5f2e9]"
                                                    : "border-[#d4d1c6] hover:border-[#283b29]"
                                                    } ${!matchingVariant
                                                        ? "cursor-not-allowed opacity-30"
                                                        : ""
                                                    } ${matchingVariant && !isAvailable
                                                        ? "text-[#88897e]"
                                                        : ""
                                                    }`}
                                            >
                                                {size.code}
                                                {matchingVariant && !isAvailable && (
                                                    <span className="absolute inset-x-1/2 top-1/2 h-px w-8 -translate-x-1/2 -rotate-45 bg-current" />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Stock and quantity */}
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-2 text-xs">
                                <span
                                    className={`size-2 rounded-full ${isInStock ? "bg-[#607c51]" : "bg-[#a04c43]"
                                        }`}
                                />
                                <span className="text-[#686b60]">
                                    {!isInStock
                                        ? "Currently unavailable"
                                        : availableStock <= 5
                                            ? `Only ${availableStock} left`
                                            : "In stock"}
                                </span>
                            </div>

                            {isInStock && (
                                <div className="flex h-10 items-center border border-[#d4d1c6]">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setQuantity((current) =>
                                                Math.max(1, current - 1)
                                            )
                                        }
                                        disabled={quantity <= 1}
                                        aria-label="Decrease quantity"
                                        className="size-10 text-lg disabled:opacity-30"
                                    >
                                        −
                                    </button>
                                    <span className="w-8 text-center text-xs tabular-nums">
                                        {quantity}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setQuantity((current) =>
                                                Math.min(availableStock, current + 1)
                                            )
                                        }
                                        disabled={quantity >= availableStock}
                                        aria-label="Increase quantity"
                                        className="size-10 text-lg disabled:opacity-30"
                                    >
                                        +
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Add to bag */}
                        <button
                            type="button"
                            onClick={addToBag}
                            disabled={!isInStock || !selectedVariant}
                            className="flex min-h-14 w-full items-center justify-center bg-[#283b29] px-6 text-[11px] font-medium uppercase tracking-[0.2em] text-[#f5f2e9] transition-colors hover:bg-[#172719] disabled:cursor-not-allowed disabled:bg-[#9a9b8e]"
                        >
                            {!isInStock ? "Sold out" : "Add to bag"}
                        </button>

                        <p className="mt-3 text-center text-[10px] leading-5 text-[#88897e]">
                            Your selected variant and quantity will be saved to your bag.
                        </p>

                        <div className="my-8 h-px bg-[#dcd9ce]" />

                        {/* Product details */}
                        <div className="space-y-5">
                            {product.description && (
                                <details open className="group border-b border-[#dcd9ce] pb-5">
                                    <summary className="flex cursor-pointer list-none items-center justify-between text-[10px] uppercase tracking-[0.16em]">
                                        Description
                                        <span className="text-lg transition-transform group-open:rotate-45">
                                            +
                                        </span>
                                    </summary>
                                    <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#686b60]">
                                        {product.description}
                                    </p>
                                </details>
                            )}

                            {(product.material ||
                                product.fit ||
                                product.careInstructions ||
                                attributes.length > 0) && (
                                    <details className="group border-b border-[#dcd9ce] pb-5">
                                        <summary className="flex cursor-pointer list-none items-center justify-between text-[10px] uppercase tracking-[0.16em]">
                                            Product information
                                            <span className="text-lg transition-transform group-open:rotate-45">
                                                +
                                            </span>
                                        </summary>

                                        <div className="mt-4 space-y-3 text-sm text-[#686b60]">
                                            {product.material && (
                                                <p>
                                                    <span className="text-[#182019]">Material:</span>{" "}
                                                    {product.material}
                                                </p>
                                            )}
                                            {product.fit && (
                                                <p>
                                                    <span className="text-[#182019]">Fit:</span>{" "}
                                                    {product.fit}
                                                </p>
                                            )}
                                            {attributes.map(([key, value]) => (
                                                <p key={key}>
                                                    <span className="text-[#182019]">
                                                        {key}:
                                                    </span>{" "}
                                                    {String(value)}
                                                </p>
                                            ))}
                                            {product.careInstructions && (
                                                <p className="whitespace-pre-line">
                                                    <span className="text-[#182019]">
                                                        Care instructions:
                                                    </span>{" "}
                                                    {product.careInstructions}
                                                </p>
                                            )}
                                        </div>
                                    </details>
                                )}
                        </div>

                        <Link
                            href={collectionHref}
                            className="mt-8 inline-flex w-fit items-center gap-3 text-[10px] uppercase tracking-[0.16em] text-[#686b60] transition-colors hover:text-[#182019]"
                        >
                            <span aria-hidden="true">←</span>
                            Back to collection
                        </Link>
                    </section>
                </div>
            </div>
        </div>
    );
}