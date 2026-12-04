
"use client";

import { ArrowUpRight, Images, Pencil } from "lucide-react";
import Link from "next/link";
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";
import { toast } from "sonner";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type ProductStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";
type ProductGender = "MEN" | "WOMEN" | "UNISEX";

type ProductImage = {
    id: string;
    url: string;
    altText: string | null;
    sortOrder: number;
    isPrimary: boolean;
    variantId: string | null;
};

type InventoryMovement = {
    id: string;
    type: "STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT" | "RETURN";
    quantity: number;
    reason: string | null;
    referenceType: string | null;
    referenceId: string | null;
    createdAt: string;
};

type ProductVariant = {
    id: string;
    sku: string;
    price: string | number;
    compareAtPrice: string | number | null;
    costPrice: string | number | null;
    currency: string;
    isActive: boolean;
    sortOrder: number;
    size: { id: string; name: string; code: string } | null;
    color: {
        id: string;
        name: string;
        slug: string;
        hexCode: string | null;
    } | null;
    images: ProductImage[];
    inventory: {
        id: string;
        quantity: number;
        reservedQuantity: number;
        lowStockThreshold: number;
        movements: InventoryMovement[];
    } | null;
};

type Product = {
    id: string;
    name: string;
    slug: string;
    shortDescription: string | null;
    description: string | null;
    status: ProductStatus;
    gender: ProductGender;
    categoryId: string;
    category: { id: string; name: string; slug: string };
    material: string | null;
    fit: string | null;
    careInstructions: string | null;
    attributes: unknown;
    seoTitle: string | null;
    seoDescription: string | null;
    publishedAt: string | null;
    archivedAt: string | null;
    createdAt: string;
    updatedAt: string;
    images: ProductImage[];
    variants: ProductVariant[];
};

const money = (value: string | number | null | undefined) => {
    if (value === null || value === undefined) return "—";

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(value));
};

const date = (value: string | null | undefined) => {
    if (!value) return "—";

    return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(new Date(value));
};

const dateTime = (value: string) =>
    new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(value));

const statusLabel: Record<ProductStatus, string> = {
    ACTIVE: "Published",
    DRAFT: "Draft",
    ARCHIVED: "Archived",
};

const statusStyle: Record<ProductStatus, string> = {
    ACTIVE: "bg-emerald-50 text-emerald-800 ring-emerald-700/10",
    DRAFT: "bg-amber-50 text-amber-800 ring-amber-700/10",
    ARCHIVED: "bg-red-100 text-red-600 ring-red-500/10",
};

function SectionHeading({
    eyebrow,
    title,
    detail,
}: {
    eyebrow: string;
    title: string;
    detail?: string;
}) {
    return (
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#858779]">
                    {eyebrow}
                </p>
                <h2 className="mt-1 font-serif text-2xl tracking-tight text-[#293023]">
                    {title}
                </h2>
            </div>
            {detail && (
                <p className="text-xs text-[#858779]">{detail}</p>
            )}
        </div>
    );
}

function Metric({
    label,
    value,
    note,
}: {
    label: string;
    value: string | number;
    note?: string;
}) {
    return (
        <div className="rounded-2xl border border-[#e9e7de] bg-white p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#858779]">
                {label}
            </p>
            <p className="mt-3 text-2xl font-semibold tracking-tight text-[#293023]">
                {value}
            </p>
            {note && (
                <p className="mt-1 text-xs text-[#858779]">{note}</p>
            )}
        </div>
    );
}

function EmptyValue({ children }: { children: ReactNode }) {
    return <span className="text-sm text-[#a09f94]">{children}</span>;
}

function ProductStatusBadge({ status }: { status: ProductStatus }) {
    return (
        <span
            className={`inline-flex rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ring-1 ring-inset ${statusStyle[status]}`}
        >
            {statusLabel[status]}
        </span>
    );
}

function ProductGallery({
    images,
    productId,
}: {
    images: ProductImage[];
    productId: string;
}) {
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const orderedImages = useMemo(
        () =>
            [...images].sort(
                (a, b) =>
                    Number(b.isPrimary) - Number(a.isPrimary) ||
                    a.sortOrder - b.sortOrder,
            ),
        [images],
    );

    const selectedImage =
        orderedImages.find((image) => image.id === selectedId) ??
        orderedImages[0];

    return (
        <div>
            {/* Gallery heading and management action */}
            <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Images className="size-3.5 text-[#858779]" />

                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#858779]">
                        Product gallery
                    </span>

                    <span className="text-[10px] text-[#a4a394]">
                        / {orderedImages.length.toString().padStart(2, "0")}
                    </span>
                </div>

                <Link
                    href={`/admin/products/${productId}/images`}
                    className="group inline-flex items-center gap-1.5 text-xs font-medium text-[#39432e] transition-colors hover:text-[#687653]"
                >
                    Manage
                    <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
            </div>

            {orderedImages.length === 0 ? (
                <div className="flex aspect-4/3 items-center justify-center rounded-2xl border border-dashed border-[#dcdace] bg-[#f0efe8]">
                    <div className="text-center">
                        <span className="text-3xl text-[#a4a394]">＋</span>

                        <p className="mt-2 text-sm text-[#858779]">
                            No product images yet
                        </p>

                        <Link
                            href={`/admin/products/${productId}/images`}
                            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#39432e] hover:text-[#687653]"
                        >
                            Add your first image
                            <ArrowUpRight className="size-3.5" />
                        </Link>
                    </div>
                </div>
            ) : (
                <>
                    <div className="overflow-hidden rounded-2xl bg-[#f0efe8]">
                        <div className="aspect-4/3">
                            <img
                                src={selectedImage.url}
                                alt={selectedImage.altText ?? "Product image"}
                                className="h-full w-full object-cover"
                            />
                        </div>
                    </div>

                    <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                        {orderedImages.map((image) => (
                            <button
                                key={image.id}
                                type="button"
                                onClick={() => setSelectedId(image.id)}
                                aria-label={`View image ${image.sortOrder + 1}`}
                                className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-[#f0efe8] transition ${selectedImage.id === image.id
                                    ? "border-[#39432e]"
                                    : "border-transparent opacity-70 hover:opacity-100"
                                    }`}
                            >
                                <img
                                    src={image.url}
                                    alt={image.altText ?? ""}
                                    className="h-full w-full object-cover"
                                />

                                {image.isPrimary && (
                                    <span className="absolute bottom-0 left-0 right-0 bg-[#293023]/80 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-white">
                                        Main
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>

                    <p className="mt-2 text-xs text-[#858779]">
                        {orderedImages.length} product{" "}
                        {orderedImages.length === 1 ? "image" : "images"}
                    </p>
                </>
            )}
        </div>
    );
}

function DetailField({
    label,
    value,
}: {
    label: string;
    value: string | null | undefined;
}) {
    return (
        <div className="border-b border-[#eeece4] py-3 last:border-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#929184]">
                {label}
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#34392e]">
                {value || <EmptyValue>Not provided</EmptyValue>}
            </p>
        </div>
    );
}

function StockBadge({
    variant,
}: {
    variant: ProductVariant;
}) {
    const inventory = variant.inventory;
    const available = inventory
        ? inventory.quantity - inventory.reservedQuantity
        : 0;

    if (!variant.isActive) {
        return (
            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-600">
                Inactive
            </span>
        );
    }

    if (!inventory || available <= 0) {
        return (
            <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
                Out of stock
            </span>
        );
    }

    if (available <= inventory.lowStockThreshold) {
        return (
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                Low stock
            </span>
        );
    }

    return (
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
            In stock
        </span>
    );
}

function MovementLabel({ type }: { type: InventoryMovement["type"] }) {
    const labels: Record<InventoryMovement["type"], string> = {
        STOCK_IN: "Stock in",
        STOCK_OUT: "Stock out",
        ADJUSTMENT: "Adjustment",
        RETURN: "Return",
    };

    return labels[type];
}

export function ProductDetail({ productId }: { productId: string }) {
    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [statusUpdating, setStatusUpdating] = useState(false);
    const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);


    const loadProduct = useCallback(async (signal: AbortSignal) => {
        setLoading(true);
        setError(null);

        try {
            const response = await fetch(
                `/api/admin/products/${encodeURIComponent(productId)}`,
                {
                    method: "GET",
                    cache: "no-store",
                    signal,
                },
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ?? "Unable to retrieve this product.",
                );
            }

            if (!data.product) {
                throw new Error("The product response was incomplete.");
            }

            setProduct(data.product as Product);
        } catch (err) {
            if (err instanceof Error && err.name === "AbortError") return;

            setError(
                err instanceof Error
                    ? err.message
                    : "Something went wrong while loading the product.",
            );
        } finally {
            if (!signal.aborted) setLoading(false);
        }
    }, [productId]);

    useEffect(() => {
        const controller = new AbortController();

        void loadProduct(controller.signal);

        return () => controller.abort();
    }, [loadProduct, reloadKey]);


    const updateProductStatus = async (nextStatus: ProductStatus) => {
        if (!product || statusUpdating) return;

        setStatusUpdating(true);

        try {
            const response = await fetch(
                `/api/admin/products/${encodeURIComponent(productId)}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        status: nextStatus,
                    }),
                },
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to update product status.",
                );
            }

            if (!data.product) {
                throw new Error("The updated product response was incomplete.");
            }

            setProduct(data.product as Product);

            const messages: Record<ProductStatus, string> = {
                DRAFT: "Product saved as draft.",
                ACTIVE: "Product published successfully.",
                ARCHIVED: "Product archived successfully.",
            };

            toast.success(messages[nextStatus]);
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Something went wrong while updating the product.",
            );
        } finally {
            setStatusUpdating(false);
        }
    };

    const metrics = useMemo(() => {
        if (!product) return null;

        const activeVariants = product.variants.filter(
            (variant) => variant.isActive,
        );

        const quantities = product.variants.reduce(
            (totals, variant) => {
                totals.quantity += variant.inventory?.quantity ?? 0;
                totals.reserved += variant.inventory?.reservedQuantity ?? 0;
                return totals;
            },
            { quantity: 0, reserved: 0 },
        );

        const available = quantities.quantity - quantities.reserved;

        const prices = activeVariants.map((variant) =>
            Number(variant.price),
        );

        const lowStockCount = activeVariants.filter((variant) => {
            const inventory = variant.inventory;
            if (!inventory) return true;

            const stock = inventory.quantity - inventory.reservedQuantity;
            return stock <= inventory.lowStockThreshold;
        }).length;

        return {
            variantCount: product.variants.length,
            activeVariantCount: activeVariants.length,
            quantity: quantities.quantity,
            reserved: quantities.reserved,
            available,
            lowStockCount,
            minPrice: prices.length ? Math.min(...prices) : null,
            maxPrice: prices.length ? Math.max(...prices) : null,
        };
    }, [product]);

    const movements = useMemo(() => {
        if (!product) return [];

        return product.variants
            .flatMap((variant) =>
                (variant.inventory?.movements ?? []).map((movement) => ({
                    ...movement,
                    sku: variant.sku,
                    variantName: [
                        variant.color?.name,
                        variant.size?.name,
                    ].filter(Boolean).join(" / ") || "Standard variant",
                })),
            )
            .sort(
                (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime(),
            )
            .slice(0, 12);
    }, [product]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[#f8f7f2] p-5 md:p-8">
                <div className="mx-auto max-w-7xl animate-pulse space-y-6">
                    <div className="h-4 w-36 rounded bg-[#e8e6dc]" />
                    <div className="h-12 w-2/3 rounded bg-[#e8e6dc]" />
                    <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
                        <div className="aspect-4/3 rounded-2xl bg-[#e8e6dc]" />
                        <div className="h-80 rounded-2xl bg-[#e8e6dc]" />
                    </div>
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div
                                key={index}
                                className="h-28 rounded-2xl bg-[#e8e6dc]"
                            />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (error || !product || !metrics) {
        return (
            <div className="flex min-h-[65vh] items-center justify-center bg-[#f8f7f2] px-5">
                <div className="max-w-md text-center">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8b8b7d]">
                        Product workspace
                    </p>
                    <h1 className="mt-3 font-serif text-3xl text-[#293023]">
                        We couldn't open this product.
                    </h1>
                    <p className="mt-3 text-sm leading-6 text-[#77786d]">
                        {error ?? "The requested product could not be found."}
                    </p>
                    <div className="mt-6 flex justify-center gap-3">
                        <button
                            type="button"
                            onClick={() => setReloadKey((key) => key + 1)}
                            className="rounded-full bg-[#293023] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#414b36]"
                        >
                            Try again
                        </button>
                        <Link
                            href="/admin/products"
                            className="rounded-full border border-[#dcdace] px-5 py-3 text-xs font-semibold text-[#293023] transition hover:bg-white"
                        >
                            Back to products
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const genderLabel: Record<ProductGender, string> = {
        MEN: "Men",
        WOMEN: "Women",
        UNISEX: "Unisex",
    };

    return (
        <main className="min-h-screen bg-[#f8f7f2] px-4 py-6 md:px-8 md:py-9">
            <div className="mx-auto max-w-7xl">
                <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <Link
                            href="/admin/products"
                            className="inline-flex items-center gap-2 text-xs font-medium text-[#77786d] transition hover:text-[#293023]"
                        >
                            <span aria-hidden="true">←</span>
                            All products
                        </Link>
                        <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#898a7d]">
                            PATO / Product studio
                        </p>
                        <h1 className="mt-2 wrap-break-word font-serif text-4xl tracking-tight text-[#293023] md:text-5xl">
                            {product.name}
                        </h1>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <ProductStatusBadge status={product.status} />
                            <span className="text-xs text-[#858779]">
                                {genderLabel[product.gender]} collection
                            </span>
                            <span className="text-[#c6c3b7]">·</span>
                            <span className="text-xs text-[#858779]">
                                {product.category.name}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:min-w-47.5">
                        <button
                            type="button"
                            onClick={() => setReloadKey((key) => key + 1)}
                            disabled={loading || statusUpdating}
                            className="rounded-full border border-[#dcdace] bg-white px-4 py-2.5 text-xs font-semibold text-[#39432e] transition hover:border-[#39432e] disabled:opacity-50"
                        >
                            ↻ Refresh details
                        </button>

                        {product.status === "DRAFT" && (
                            <button
                                type="button"
                                onClick={() => void updateProductStatus("ACTIVE")}
                                disabled={statusUpdating}
                                className="rounded-xl bg-[#293023] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#414a37] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {statusUpdating ? "Updating..." : "Publish product"}
                            </button>
                        )}

                        {product.status === "ACTIVE" && (
                            <button
                                type="button"
                                onClick={() => setArchiveDialogOpen(true)}
                                disabled={statusUpdating}
                                className="rounded-xl border border-[#dcdace] bg-white px-4 py-2.5 text-sm font-semibold text-[#55574e] transition hover:border-red-300 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {statusUpdating ? "Updating..." : "Archive product"}
                            </button>
                        )}

                        {product.status === "ARCHIVED" && (
                            <button
                                type="button"
                                onClick={() => void updateProductStatus("ACTIVE")}
                                disabled={statusUpdating}
                                className="rounded-xl bg-[#293023] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#414a37] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {statusUpdating ? "Updating..." : "Restore product"}
                            </button>
                        )}

                        <Link
                            href={`/admin/products/${productId}/edit`}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
                        >
                            <Pencil className="size-4" />
                            Edit product
                        </Link>

                    </div>

                </div>

                <div className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
                    <section className="rounded-3xl border border-[#e9e7de] bg-white p-4 md:p-5">
                        <SectionHeading
                            eyebrow="Visual identity"
                            title="Product gallery"
                            detail="Primary and additional images"
                        />
                        <ProductGallery
                            images={product.images}
                            productId={product.id}
                        />
                    </section>

                    <section className="rounded-3xl border border-[#e9e7de] bg-white p-5 md:p-7">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#898a7d]">
                                    Product identity
                                </p>
                                <h2 className="mt-2 font-serif text-3xl text-[#293023]">
                                    {product.name}
                                </h2>
                                <p className="mt-2 break-all text-xs text-[#858779]">
                                    /{product.slug}
                                </p>
                            </div>
                            <ProductStatusBadge status={product.status} />
                        </div>

                        <div className="mt-7 grid grid-cols-2 gap-x-6">
                            <DetailField label="Category" value={product.category.name} />
                            <DetailField label="Gender" value={genderLabel[product.gender]} />
                            <DetailField label="Material" value={product.material} />
                            <DetailField label="Fit" value={product.fit} />
                        </div>

                        <div className="mt-5 border-t border-[#eeece4] pt-5">
                            <DetailField
                                label="Short description"
                                value={product.shortDescription}
                            />
                            <DetailField
                                label="Full description"
                                value={product.description}
                            />
                            <DetailField
                                label="Care instructions"
                                value={product.careInstructions}
                            />
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#eeece4] pt-5">
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#929184]">
                                    Created
                                </p>
                                <p className="mt-1 text-sm text-[#34392e]">
                                    {date(product.createdAt)}
                                </p>
                            </div>
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#929184]">
                                    Last updated
                                </p>
                                <p className="mt-1 text-sm text-[#34392e]">
                                    {date(product.updatedAt)}
                                </p>
                            </div>
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#929184]">
                                    Published
                                </p>
                                <p className="mt-1 text-sm text-[#34392e]">
                                    {date(product.publishedAt)}
                                </p>
                            </div>
                            <div>
                                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#929184]">
                                    Archived
                                </p>
                                <p className="mt-1 text-sm text-[#34392e]">
                                    {date(product.archivedAt)}
                                </p>
                            </div>
                        </div>
                    </section>
                </div>

                <section className="mt-7">
                    <SectionHeading
                        eyebrow="At a glance"
                        title="Product performance"
                        detail="Live figures from the product record"
                    />
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <Metric
                            label="Variants"
                            value={metrics.variantCount}
                            note={`${metrics.activeVariantCount} active`}
                        />
                        <Metric
                            label="Available stock"
                            value={metrics.available.toLocaleString("en-IN")}
                            note={`${metrics.reserved} reserved`}
                        />
                        <Metric
                            label="Price range"
                            value={
                                metrics.minPrice === null
                                    ? "—"
                                    : metrics.minPrice === metrics.maxPrice
                                        ? money(metrics.minPrice)
                                        : `${money(metrics.minPrice)} – ${money(metrics.maxPrice)}`
                            }
                            note="Active variants"
                        />
                        <Metric
                            label="Stock attention"
                            value={metrics.lowStockCount}
                            note="Low or unavailable active variants"
                        />
                    </div>
                </section>

                <section className="mt-9">
                    <SectionHeading
                        eyebrow="Catalogue structure"
                        title="Variants & pricing"
                        detail={`${product.variants.length} total variants`}
                    />

                    {product.variants.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[#dcdace] bg-white p-10 text-center text-sm text-[#858779]">
                            No variants have been added to this product.
                        </div>
                    ) : (
                        <div className="overflow-hidden rounded-2xl border border-[#e9e7de] bg-white">
                            <div className="hidden grid-cols-[1.4fr_1fr_0.8fr_0.8fr_0.8fr] gap-4 border-b border-[#eeece4] bg-[#f5f4ee] px-5 py-3 text-[9px] font-semibold uppercase tracking-[0.15em] text-[#858779] md:grid">
                                <span>Variant / SKU</span>
                                <span>Colour</span>
                                <span>Price</span>
                                <span>Available</span>
                                <span>Status</span>
                            </div>

                            <div className="divide-y divide-[#eeece4]">
                                {product.variants.map((variant) => {
                                    const inventory = variant.inventory;
                                    const available = inventory
                                        ? inventory.quantity - inventory.reservedQuantity
                                        : 0;

                                    return (
                                        <div
                                            key={variant.id}
                                            className="grid gap-3 px-5 py-4 md:grid-cols-[1.4fr_1fr_0.8fr_0.8fr_0.8fr] md:items-center md:gap-4"
                                        >
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-[#293023]">
                                                    {[variant.size?.name, variant.color?.name]
                                                        .filter(Boolean)
                                                        .join(" / ") || "Standard variant"}
                                                </p>
                                                <p className="mt-1 truncate text-[10px] tracking-wide text-[#929184]">
                                                    {variant.sku}
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-2 text-xs text-[#55594d]">
                                                {variant.color?.hexCode && (
                                                    <span
                                                        className="h-4 w-4 rounded-full border border-black/10"
                                                        style={{ backgroundColor: variant.color.hexCode }}
                                                    />
                                                )}
                                                {variant.color?.name ?? "—"}
                                            </div>

                                            <div>
                                                <p className="text-sm font-semibold text-[#293023]">
                                                    {money(variant.price)}
                                                </p>
                                                {variant.compareAtPrice !== null && (
                                                    <p className="text-[10px] text-[#929184] line-through">
                                                        {money(variant.compareAtPrice)}
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <p className="text-sm font-semibold text-[#293023]">
                                                    {available}
                                                </p>
                                                <p className="text-[10px] text-[#929184]">
                                                    {inventory?.reservedQuantity ?? 0} reserved
                                                </p>
                                            </div>

                                            <div>
                                                <StockBadge variant={variant} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </section>

                <section className="mt-9">
                    <SectionHeading
                        eyebrow="Inventory activity"
                        title="Recent stock movements"
                        detail="Latest recorded movements across variants"
                    />

                    {movements.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[#dcdace] bg-white p-9 text-center">
                            <p className="text-sm font-medium text-[#39432e]">
                                No stock activity recorded yet
                            </p>
                            <p className="mt-1 text-xs text-[#858779]">
                                Inventory movements will appear here when stock is managed.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-hidden rounded-2xl border border-[#e9e7de] bg-white">
                            <div className="divide-y divide-[#eeece4]">
                                {movements.map((movement) => (
                                    <div
                                        key={movement.id}
                                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                                    >
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-[#293023]">
                                                <MovementLabel type={movement.type} />
                                            </p>
                                            <p className="mt-1 text-xs text-[#858779]">
                                                {movement.variantName} · {movement.sku}
                                            </p>
                                            {movement.reason && (
                                                <p className="mt-1 text-xs text-[#858779]">
                                                    {movement.reason}
                                                </p>
                                            )}
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm font-semibold tabular-nums text-[#293023]">
                                                {movement.quantity}
                                            </p>
                                            <p className="mt-1 text-[10px] text-[#929184]">
                                                {dateTime(movement.createdAt)}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </section>

                <section className="mt-9 grid gap-5 lg:grid-cols-2">
                    <div className="rounded-2xl border border-[#e9e7de] bg-white p-5">
                        <SectionHeading
                            eyebrow="Search visibility"
                            title="SEO information"
                        />
                        <DetailField label="SEO title" value={product.seoTitle} />
                        <DetailField
                            label="SEO description"
                            value={product.seoDescription}
                        />
                        <DetailField label="Product slug" value={product.slug} />
                    </div>

                    <div className="rounded-2xl border border-[#e9e7de] bg-white p-5">
                        <SectionHeading
                            eyebrow="Record information"
                            title="Product reference"
                        />
                        <DetailField label="Product ID" value={product.id} />
                        <DetailField label="Category ID" value={product.categoryId} />
                        <DetailField
                            label="Total recorded stock"
                            value={metrics.quantity.toLocaleString("en-IN")}
                        />
                        <DetailField
                            label="Reserved stock"
                            value={metrics.reserved.toLocaleString("en-IN")}
                        />
                    </div>
                </section>

                <footer className="mt-10 border-t border-[#e5e3d9] py-5 text-center">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-[#a09f94]">
                        PATO · Product studio
                    </p>
                </footer>

                <AlertDialog
                    open={archiveDialogOpen}
                    onOpenChange={setArchiveDialogOpen}
                >
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>
                                Archive this product?
                            </AlertDialogTitle>

                            <AlertDialogDescription>
                                Are you sure you want to archive
                                {product ? ` "${product.name}"` : " this product"}?
                                The product will no longer be active in your
                                storefront. You can restore it later.
                            </AlertDialogDescription>
                        </AlertDialogHeader>

                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={statusUpdating}>
                                Cancel
                            </AlertDialogCancel>

                            <AlertDialogAction
                                disabled={statusUpdating}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => {
                                    void updateProductStatus("ARCHIVED");
                                }}
                            >
                                {statusUpdating ? "Archiving..." : "Archive product"}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
        </main>
    );
}
