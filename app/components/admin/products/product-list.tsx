
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type ProductStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";
type ProductGender = "MEN" | "WOMEN" | "UNISEX";
type SortBy = "createdAt" | "updatedAt" | "name";

type Product = {
    id: string;
    name: string;
    slug: string;
    shortDescription: string | null;
    status: ProductStatus;
    gender: ProductGender;
    categoryId: string;
    publishedAt: string | null;
    archivedAt: string | null;
    createdAt: string;
    updatedAt: string;
    category: {
        id: string;
        name: string;
        slug: string;
    };
    images: {
        url: string;
        altText: string | null;
    }[];
    variantCount: number;
    activeVariantCount: number;
    imageCount: number;
    totalStock: number;
    availableStock: number;
    minPrice: number | null;
    maxPrice: number | null;
};

type Pagination = {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
};

type ProductResponse = {
    message: string;
    products: Product[];
    pagination: Pagination;
};

const PAGE_SIZE = 12;

const statusFilters: {
    label: string;
    value: "" | ProductStatus;
}[] = [
        { label: "All products", value: "" },
        { label: "Published", value: "ACTIVE" },
        { label: "Drafts", value: "DRAFT" },
        { label: "Archived", value: "ARCHIVED" },
    ];

const genderFilters: {
    label: string;
    value: "" | ProductGender;
}[] = [
        { label: "All genders", value: "" },
        { label: "Men", value: "MEN" },
        { label: "Women", value: "WOMEN" },
        { label: "Unisex", value: "UNISEX" },
    ];

function formatPrice(price: number) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(price);
}

function formatPriceRange(product: Product) {
    if (product.minPrice === null || product.maxPrice === null) {
        return "Price unavailable";
    }

    if (product.minPrice === product.maxPrice) {
        return formatPrice(product.minPrice);
    }

    return `${formatPrice(product.minPrice)} – ${formatPrice(product.maxPrice)}`;
}

function formatDate(date: string) {
    return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(new Date(date));
}

function StatusLabel({ status }: { status: ProductStatus }) {
    const styles: Record<ProductStatus, string> = {
        ACTIVE: "border-emerald-200 bg-emerald-50 text-emerald-800",
        DRAFT: "border-amber-200 bg-amber-50 text-amber-800",
        ARCHIVED: "border-stone-200 bg-stone-100 text-stone-600",
    };

    const labels: Record<ProductStatus, string> = {
        ACTIVE: "Published",
        DRAFT: "Draft",
        ARCHIVED: "Archived",
    };

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${styles[status]}`}
        >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {labels[status]}
        </span>
    );
}

function ProductImage({ product }: { product: Product }) {
    const image = product.images[0];

    return (
        <div className="relative h-17 w-14.5 shrink-0 overflow-hidden rounded-lg border border-[#e9e7df] bg-[#f0eee7]">
            {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={image.url}
                    alt={image.altText || product.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                />
            ) : (
                <div className="flex h-full w-full items-center justify-center text-[#96968b]">
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.3"
                        className="h-6 w-6"
                        aria-hidden="true"
                    >
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <circle cx="8.5" cy="8.5" r="1.5" />
                        <path d="m21 15-5-5L5 21" />
                    </svg>
                </div>
            )}
        </div>
    );
}

function SearchIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            className="h-4.5 w-4.5"
            aria-hidden="true"
        >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
        </svg>
    );
}

function PlusIcon() {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-4 w-4"
            aria-hidden="true"
        >
            <path d="M12 5v14M5 12h14" />
        </svg>
    );
}

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-4 w-4"
            aria-hidden="true"
        >
            {direction === "left" ? (
                <path d="m15 18-6-6 6-6" />
            ) : (
                <path d="m9 18 6-6-6-6" />
            )}
        </svg>
    );
}

function ProductSkeleton() {
    return (
        <div className="animate-pulse">
            {Array.from({ length: 5 }).map((_, index) => (
                <div
                    key={index}
                    className="flex items-center gap-4 border-b border-[#eeece5] px-5 py-4"
                >
                    <div className="h-17 w-14.5 rounded-lg bg-[#eeece5]" />
                    <div className="flex-1 space-y-2">
                        <div className="h-3 w-36 rounded bg-[#eeece5]" />
                        <div className="h-2.5 w-24 rounded bg-[#eeece5]" />
                    </div>
                    <div className="hidden h-4 w-20 rounded bg-[#eeece5] sm:block" />
                    <div className="h-5 w-16 rounded-full bg-[#eeece5]" />
                </div>
            ))}
        </div>
    );
}

export function ProductList() {
    const [products, setProducts] = useState<Product[]>([]);
    const [pagination, setPagination] = useState<Pagination | null>(null);

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<"" | ProductStatus>("");
    const [gender, setGender] = useState<"" | ProductGender>("");
    const [sortBy, setSortBy] = useState<SortBy>("createdAt");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    const loadProducts = useCallback(
        async (signal: AbortSignal) => {
            setLoading(true);
            setError("");

            const params = new URLSearchParams({
                page: String(page),
                limit: String(PAGE_SIZE),
                sortBy,
                sortOrder,
            });

            if (search.trim()) params.set("search", search.trim());
            if (status) params.set("status", status);
            if (gender) params.set("gender", gender);

            try {
                const response = await fetch(
                    `/api/admin/products?${params.toString()}`,
                    {
                        method: "GET",
                        cache: "no-store",
                        signal,
                    },
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Unable to load products.",
                    );
                }

                const data = result as ProductResponse;

                setProducts(data.products);
                setPagination(data.pagination);
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") {
                    return;
                }

                setError(
                    error instanceof Error
                        ? error.message
                        : "Something went wrong while loading products.",
                );
                setProducts([]);
                setPagination(null);
            } finally {
                if (!signal.aborted) {
                    setLoading(false);
                }
            }
        },
        [page, search, status, gender, sortBy, sortOrder],
    );

    useEffect(() => {
        const controller = new AbortController();

        const timeout = window.setTimeout(() => {
            void loadProducts(controller.signal);
        }, 250);

        return () => {
            window.clearTimeout(timeout);
            controller.abort();
        };
    }, [loadProducts, reloadKey]);

    const refresh = () => setReloadKey((current) => current + 1);

    const changeStatus = (value: "" | ProductStatus) => {
        setStatus(value);
        setPage(1);
    };

    const changeGender = (value: "" | ProductGender) => {
        setGender(value);
        setPage(1);
    };

    const totalVisibleStock = products.reduce(
        (total, product) => total + product.availableStock,
        0,
    );

    const totalVisibleVariants = products.reduce(
        (total, product) => total + product.variantCount,
        0,
    );

    return (
        <div className="min-h-full bg-[#f8f7f2] text-[#25291f]">
            <div className="mx-auto w-full max-w-[1600px] px-4 py-7 sm:px-6 lg:px-9 lg:py-10">
                {/* Page heading */}
                <div className="flex flex-col justify-between gap-5 border-b border-[#e5e3da] pb-7 sm:flex-row sm:items-end">
                    <div>
                        <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#88897e]">
                            <span>Catalogue</span>
                            <span className="text-[#b4b2a8]">/</span>
                            <span>Product studio</span>
                        </div>

                        <h1 className="font-serif text-[38px] leading-none tracking-[-0.045em] sm:text-[48px]">
                            Products<span className="text-[#8b927b]">.</span>
                        </h1>

                        <p className="mt-3 max-w-lg text-sm leading-6 text-[#77796f]">
                            Every detail matters. Manage your products,
                            collections and inventory from one place.
                        </p>
                    </div>

                    <Link
                        href="/admin/products/new"
                        className="inline-flex h-11 w-fit items-center justify-center gap-2 rounded-md bg-[#293023] px-5 text-sm font-medium text-[#f7f5ec] transition hover:bg-[#414a37] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#293023]"
                    >
                        <PlusIcon />
                        Add new product
                    </Link>
                </div>

                {/* Catalogue summary */}
                <div className="grid grid-cols-1 gap-3 py-6 sm:grid-cols-3">
                    <div className="rounded-xl border border-[#e8e6de] bg-[#fdfcf8] p-4 sm:p-5">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#85867b]">
                            Products on this page
                        </p>
                        <div className="mt-3 flex items-end justify-between">
                            <span className="font-serif text-3xl tracking-tight">
                                {loading ? "—" : products.length}
                            </span>
                            <span className="text-[11px] text-[#929287]">
                                {pagination
                                    ? `of ${pagination.total} matching`
                                    : "Catalogue"}
                            </span>
                        </div>
                    </div>

                    <div className="rounded-xl border border-[#e8e6de] bg-[#fdfcf8] p-4 sm:p-5">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#85867b]">
                            Variants represented
                        </p>
                        <div className="mt-3 flex items-end justify-between">
                            <span className="font-serif text-3xl tracking-tight">
                                {loading ? "—" : totalVisibleVariants}
                            </span>
                            <span className="text-[11px] text-[#929287]">
                                Current page
                            </span>
                        </div>
                    </div>

                    <div className="rounded-xl border border-[#e8e6de] bg-[#fdfcf8] p-4 sm:p-5">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#85867b]">
                            Available stock
                        </p>
                        <div className="mt-3 flex items-end justify-between">
                            <span className="font-serif text-3xl tracking-tight">
                                {loading
                                    ? "—"
                                    : totalVisibleStock.toLocaleString("en-IN")}
                            </span>
                            <span className="text-[11px] text-[#929287]">
                                Units · Current page
                            </span>
                        </div>
                    </div>
                </div>

                {/* Search and filters */}
                <div className="rounded-xl border border-[#e8e6de] bg-[#fdfcf8]">
                    <div className="flex flex-col gap-4 p-4 sm:p-5">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                            <div className="relative min-w-0 flex-1">
                                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929287]">
                                    <SearchIcon />
                                </span>
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setPage(1);
                                    }}
                                    placeholder="Search by product name or slug..."
                                    aria-label="Search products"
                                    className="h-11 w-full rounded-md border border-[#e7e5dc] bg-[#fbfaf6] pl-11 pr-4 text-sm outline-none transition placeholder:text-[#aaa99f] focus:border-[#777e68] focus:ring-2 focus:ring-[#777e68]/10"
                                />
                            </div>

                            <div className="flex flex-col gap-2 min-[420px]:flex-row">
                                <select
                                    value={gender}
                                    onChange={(event) =>
                                        changeGender(
                                            event.target.value as
                                            | ""
                                            | ProductGender,
                                        )
                                    }
                                    aria-label="Filter by gender"
                                    className="h-11 rounded-md border border-[#e7e5dc] bg-[#fbfaf6] px-3 text-sm text-[#55574e] outline-none focus:border-[#777e68]"
                                >
                                    {genderFilters.map((filter) => (
                                        <option
                                            key={filter.value || "all"}
                                            value={filter.value}
                                        >
                                            {filter.label}
                                        </option>
                                    ))}
                                </select>

                                <select
                                    value={`${sortBy}:${sortOrder}`}
                                    onChange={(event) => {
                                        const [nextSort, nextOrder] =
                                            event.target.value.split(":");
                                        setSortBy(nextSort as SortBy);
                                        setSortOrder(
                                            nextOrder as "asc" | "desc",
                                        );
                                        setPage(1);
                                    }}
                                    aria-label="Sort products"
                                    className="h-11 rounded-md border border-[#e7e5dc] bg-[#fbfaf6] px-3 text-sm text-[#55574e] outline-none focus:border-[#777e68]"
                                >
                                    <option value="createdAt:desc">
                                        Newest first
                                    </option>
                                    <option value="createdAt:asc">
                                        Oldest first
                                    </option>
                                    <option value="updatedAt:desc">
                                        Recently updated
                                    </option>
                                    <option value="name:asc">
                                        Name A–Z
                                    </option>
                                    <option value="name:desc">
                                        Name Z–A
                                    </option>
                                </select>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {statusFilters.map((filter) => {
                                    const selected = status === filter.value;

                                    return (
                                        <button
                                            key={filter.value || "all"}
                                            type="button"
                                            onClick={() =>
                                                changeStatus(filter.value)
                                            }
                                            aria-pressed={selected}
                                            className={`rounded-full px-3.5 py-2 text-xs font-medium transition ${selected
                                                ? "bg-[#293023] text-[#f7f5ec]"
                                                : "text-[#77796f] hover:bg-[#efeee7] hover:text-[#303529]"
                                                }`}
                                        >
                                            {filter.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <button
                                type="button"
                                onClick={refresh}
                                disabled={loading}
                                className="inline-flex items-center gap-2 rounded-md px-2 py-2 text-xs font-medium text-[#77796f] transition hover:text-[#293023] disabled:opacity-50"
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.7"
                                    className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                                    aria-hidden="true"
                                >
                                    <path d="M20 7v5h-5M4 17v-5h5" />
                                    <path d="M5.6 9a7 7 0 0 1 11.8-2L20 12M4 12l2.6 5a7 7 0 0 0 11.8-2" />
                                </svg>
                                Refresh
                            </button>
                        </div>
                    </div>

                    {/* Table heading */}
                    <div className="hidden grid-cols-[minmax(240px,2fr)_minmax(100px,0.8fr)_minmax(100px,0.8fr)_minmax(100px,0.8fr)_minmax(110px,0.8fr)_80px] gap-4 border-y border-[#eeece5] bg-[#f8f7f2] px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8b8b80] lg:grid">
                        <span>Product</span>
                        <span>Category</span>
                        <span>Price range</span>
                        <span>Available stock</span>
                        <span>Status</span>
                        <span className="text-right">Action</span>
                    </div>

                    {/* Product results */}
                    {loading ? (
                        <ProductSkeleton />
                    ) : error ? (
                        <div className="px-5 py-16 text-center">
                            <p className="font-serif text-2xl">
                                We couldn't load your catalogue.
                            </p>
                            <p className="mt-2 text-sm text-[#85867b]">
                                {error}
                            </p>
                            <button
                                type="button"
                                onClick={refresh}
                                className="mt-5 rounded-md bg-[#293023] px-5 py-2.5 text-sm text-white transition hover:bg-[#414a37]"
                            >
                                Try again
                            </button>
                        </div>
                    ) : products.length === 0 ? (
                        <div className="px-5 py-16 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#efeee7] text-[#77796f]">
                                <SearchIcon />
                            </div>
                            <h2 className="mt-5 font-serif text-2xl">
                                {search || status || gender
                                    ? "No matching products"
                                    : "Your catalogue starts here."}
                            </h2>
                            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#85867b]">
                                {search || status || gender
                                    ? "Try adjusting your search or filters to find what you're looking for."
                                    : "Add your first PATO product and start building your collection."}
                            </p>
                            {search || status || gender ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearch("");
                                        setStatus("");
                                        setGender("");
                                        setPage(1);
                                    }}
                                    className="mt-5 text-sm font-semibold text-[#414a37] underline underline-offset-4"
                                >
                                    Clear filters
                                </button>
                            ) : (
                                <Link
                                    href="/admin/products/new"
                                    className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#293023] px-5 py-3 text-sm text-white transition hover:bg-[#414a37]"
                                >
                                    <PlusIcon />
                                    Create first product
                                </Link>
                            )}
                        </div>
                    ) : (
                        <div>
                            {products.map((product) => (
                                <div
                                    key={product.id}
                                    className="grid grid-cols-1 gap-3 border-b border-[#eeece5] px-4 py-4 transition last:border-b-0 hover:bg-[#faf9f4] sm:px-5 lg:grid-cols-[minmax(240px,2fr)_minmax(100px,0.8fr)_minmax(100px,0.8fr)_minmax(100px,0.8fr)_minmax(110px,0.8fr)_80px] lg:items-center lg:gap-4"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <ProductImage product={product} />

                                        <div className="min-w-0 flex-1">
                                            <Link
                                                href={`/admin/products/${product.id}`}
                                                className="block truncate text-sm font-semibold text-[#303529] transition hover:text-[#727c5e]"
                                            >
                                                {product.name}
                                            </Link>
                                            <p className="mt-1 truncate text-xs text-[#85867b]">
                                                {product.slug}
                                            </p>
                                            <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-[#a09f94]">
                                                {product.gender} ·{" "}
                                                {product.variantCount}{" "}
                                                {product.variantCount === 1
                                                    ? "variant"
                                                    : "variants"}
                                            </p>
                                        </div>

                                        <div className="lg:hidden">
                                            <StatusLabel status={product.status} />
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between text-sm lg:block">
                                        <span className="text-xs text-[#99998e] lg:hidden">
                                            Category
                                        </span>
                                        <span className="text-[#65675d]">
                                            {product.category.name}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between text-sm lg:block">
                                        <span className="text-xs text-[#99998e] lg:hidden">
                                            Price
                                        </span>
                                        <span className="font-medium text-[#34382e]">
                                            {formatPriceRange(product)}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between text-sm lg:block">
                                        <span className="text-xs text-[#99998e] lg:hidden">
                                            Available stock
                                        </span>
                                        <span
                                            className={`font-medium ${product.availableStock === 0
                                                ? "text-red-700"
                                                : "text-[#555b49]"
                                                }`}
                                        >
                                            {product.availableStock.toLocaleString(
                                                "en-IN",
                                            )}
                                            <span className="ml-1 text-xs font-normal text-[#99998e]">
                                                units
                                            </span>
                                        </span>
                                    </div>

                                    <div className="hidden lg:block">
                                        <StatusLabel status={product.status} />
                                    </div>

                                    <div className="flex items-center justify-between border-t border-[#eeece5] pt-3 lg:justify-end lg:border-0 lg:pt-0">
                                        <span className="text-[11px] text-[#99998e] lg:hidden">
                                            Updated {formatDate(product.updatedAt)}
                                        </span>

                                        <Link
                                            href={`/admin/products/${product.id}`}
                                            aria-label={`View ${product.name}`}
                                            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#e5e3da] px-3 text-xs font-medium text-[#55574e] transition hover:border-[#a7ad98] hover:bg-[#f3f2eb] hover:text-[#293023]"
                                        >
                                            View
                                            <span aria-hidden="true">↗</span>
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Pagination */}
                    {!loading && !error && pagination && products.length > 0 && (
                        <div className="flex flex-col gap-3 border-t border-[#eeece5] bg-[#faf9f5] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                            <p className="text-xs text-[#85867b]">
                                Showing{" "}
                                <span className="font-semibold text-[#44483d]">
                                    {(pagination.page - 1) *
                                        pagination.limit +
                                        1}
                                    {"–"}
                                    {Math.min(
                                        pagination.page * pagination.limit,
                                        pagination.total,
                                    )}
                                </span>{" "}
                                of{" "}
                                <span className="font-semibold text-[#44483d]">
                                    {pagination.total}
                                </span>{" "}
                                products
                            </p>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={!pagination.hasPreviousPage}
                                    onClick={() =>
                                        setPage((current) =>
                                            Math.max(current - 1, 1),
                                        )
                                    }
                                    className="inline-flex h-9 items-center gap-1 rounded-md border border-[#e5e3da] px-3 text-xs font-medium text-[#55574e] transition hover:bg-[#efeee7] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronIcon direction="left" />
                                    Previous
                                </button>

                                <span className="px-2 text-xs tabular-nums text-[#77796f]">
                                    {pagination.page} /{" "}
                                    {Math.max(pagination.totalPages, 1)}
                                </span>

                                <button
                                    type="button"
                                    disabled={!pagination.hasNextPage}
                                    onClick={() =>
                                        setPage((current) => current + 1)
                                    }
                                    className="inline-flex h-9 items-center gap-1 rounded-md border border-[#e5e3da] px-3 text-xs font-medium text-[#55574e] transition hover:bg-[#efeee7] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                    <ChevronIcon direction="right" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex flex-col gap-1 py-5 text-[10px] uppercase tracking-[0.14em] text-[#aaa99f] sm:flex-row sm:items-center sm:justify-between">
                    <span>PATO · Product Studio</span>
                    <span>Thoughtfully made. Carefully managed.</span>
                </div>
            </div>
        </div>
    );
}
