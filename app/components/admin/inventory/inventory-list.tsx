
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    Package,
    RefreshCw,
    Search,
    Warehouse,
} from "lucide-react";

type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

type InventoryItem = {
    id: string;
    quantity: number;
    reservedQuantity: number;
    lowStockThreshold: number;
    availableQuantity: number;
    stockStatus: StockStatus;
    updatedAt: string;
    variant: {
        id: string;
        sku: string;
        price: string;
        product: {
            id: string;
            name: string;
            status: "DRAFT" | "ACTIVE" | "ARCHIVED";
            gender: "MEN" | "WOMEN" | "UNISEX";
            category: {
                name: string;
            } | null;
        };
        size: {
            name: string;
            code: string;
        } | null;
        color: {
            name: string;
            hexCode: string;
        } | null;
    };
};

type InventorySummary = {
    totalVariants: number;
    totalStock: number;
    availableStock: number;
    lowStockVariants: number;
    outOfStockVariants: number;
};

type Pagination = {
    page: number;
    limit: number;
    totalRecords: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
};

type InventoryResponse = {
    message: string;
    summary: InventorySummary;
    inventory: InventoryItem[];
    pagination: Pagination;
};

const PAGE_SIZE = 20;

const EMPTY_SUMMARY: InventorySummary = {
    totalVariants: 0,
    totalStock: 0,
    availableStock: 0,
    lowStockVariants: 0,
    outOfStockVariants: 0,
};

function formatNumber(value: number) {
    return new Intl.NumberFormat("en-IN").format(value);
}

function formatPrice(value: string) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(value));
}

function formatDate(value: string) {
    return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(new Date(value));
}

function StockBadge({ status }: { status: StockStatus }) {
    const styles: Record<StockStatus, string> = {
        IN_STOCK: "bg-[#e9efe7] text-[#3d6845]",
        LOW_STOCK: "bg-[#f5eedc] text-[#92702b]",
        OUT_OF_STOCK: "bg-[#f4e7e4] text-[#a34c40]",
    };

    const labels: Record<StockStatus, string> = {
        IN_STOCK: "In stock",
        LOW_STOCK: "Low stock",
        OUT_OF_STOCK: "Out of stock",
    };

    return (
        <span
            className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${styles[status]}`}
        >
            {labels[status]}
        </span>
    );
}

function SummaryCard({
    label,
    value,
    description,
    icon: Icon,
}: {
    label: string;
    value: number;
    description: string;
    icon: typeof Package;
}) {
    return (
        <div className="rounded-xl border border-[#e8e6de] bg-[#fdfcf8] p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-sm text-[#85867b]">{label}</p>
                    <p className="mt-3 font-serif text-3xl text-[#25291f]">
                        {formatNumber(value)}
                    </p>
                    <p className="mt-2 text-xs text-[#85867b]">
                        {description}
                    </p>
                </div>

                <div className="rounded-lg bg-[#f1f0e9] p-3 text-[#59604d]">
                    <Icon size={19} strokeWidth={1.7} />
                </div>
            </div>
        </div>
    );
}

function InventorySkeleton() {
    return (
        <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, index) => (
                <div
                    key={index}
                    className="h-[76px] animate-pulse rounded-lg bg-[#eeece5]"
                />
            ))}
        </div>
    );
}

export function InventoryList() {
    const [inventory, setInventory] = useState<InventoryItem[]>([]);
    const [summary, setSummary] =
        useState<InventorySummary>(EMPTY_SUMMARY);
    const [pagination, setPagination] = useState<Pagination | null>(null);

    const [search, setSearch] = useState("");
    const [productStatus, setProductStatus] = useState("");
    const [gender, setGender] = useState("");
    const [sortBy, setSortBy] = useState("updatedAt");
    const [sortOrder, setSortOrder] = useState("desc");

    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        const timeout = window.setTimeout(async () => {
            setLoading(true);
            setError("");

            try {
                const params = new URLSearchParams({
                    page: String(page),
                    limit: String(PAGE_SIZE),
                    sortBy,
                    sortOrder,
                });

                if (search.trim()) {
                    params.set("search", search.trim());
                }

                if (productStatus) {
                    params.set("productStatus", productStatus);
                }

                if (gender) {
                    params.set("gender", gender);
                }

                const response = await fetch(
                    `/api/admin/inventory?${params.toString()}`,
                    {
                        method: "GET",
                        cache: "no-store",
                        signal: controller.signal,
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Unable to retrieve inventory."
                    );
                }

                const data = result as InventoryResponse;

                setInventory(data.inventory);
                setSummary(data.summary);
                setPagination(data.pagination);
            } catch (err) {
                if (err instanceof Error && err.name === "AbortError") {
                    return;
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : "Something went wrong while loading inventory."
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }, 250);

        return () => {
            window.clearTimeout(timeout);
            controller.abort();
        };
    }, [
        page,
        search,
        productStatus,
        gender,
        sortBy,
        sortOrder,
        reloadKey,
    ]);

    function handleSearch(value: string) {
        setSearch(value);
        setPage(1);
    }

    function handleProductStatus(value: string) {
        setProductStatus(value);
        setPage(1);
    }

    function handleGender(value: string) {
        setGender(value);
        setPage(1);
    }

    function handleSortBy(value: string) {
        setSortBy(value);
        setPage(1);
    }

    function toggleSortOrder() {
        setSortOrder((current) => current === "asc" ? "desc" : "asc");
        setPage(1);
    }

    return (
        <div className="min-h-screen bg-[#f8f7f2] px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-[1500px] space-y-7">

                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-medium tracking-[0.2em] text-[#85867b]">
                            CATALOG / INVENTORY
                        </p>

                        <h1 className="mt-2 font-serif text-3xl text-[#25291f] sm:text-4xl">
                            Inventory
                        </h1>

                        <p className="mt-2 text-sm text-[#85867b]">
                            Monitor stock levels and product availability.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setReloadKey((key) => key + 1)}
                        disabled={loading}
                        className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg border border-[#deddd4] bg-[#fdfcf8] px-4 text-sm font-medium text-[#424638] transition hover:bg-[#f1f0e9] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
                    >
                        <RefreshCw
                            size={15}
                            className={loading ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>
                </div>

                {/* Summary */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <SummaryCard
                        label="Total variants"
                        value={summary.totalVariants}
                        description="Tracked product variants"
                        icon={Package}
                    />

                    <SummaryCard
                        label="Total stock"
                        value={summary.totalStock}
                        description="Physical units in inventory"
                        icon={Warehouse}
                    />

                    <SummaryCard
                        label="Available stock"
                        value={summary.availableStock}
                        description="Units available for sale"
                        icon={ClipboardList}
                    />

                    <SummaryCard
                        label="Low / out of stock"
                        value={
                            summary.lowStockVariants +
                            summary.outOfStockVariants
                        }
                        description={`${formatNumber(summary.lowStockVariants)} low · ${formatNumber(summary.outOfStockVariants)} out of stock`}
                        icon={AlertCircle}
                    />
                </div>

                {/* Inventory section */}
                <section className="overflow-hidden rounded-xl border border-[#e8e6de] bg-[#fdfcf8]">
                    <div className="border-b border-[#eeece5] p-5 sm:p-6">
                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                            <div>
                                <h2 className="font-serif text-xl text-[#25291f]">
                                    Stock overview
                                </h2>
                                <p className="mt-1 text-sm text-[#85867b]">
                                    {pagination
                                        ? `${formatNumber(pagination.totalRecords)} inventory records`
                                        : "Loading inventory records..."}
                                </p>
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                                {/* Search */}
                                <div className="relative min-w-0 sm:w-64">
                                    <Search
                                        size={16}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#85867b]"
                                    />
                                    <input
                                        type="search"
                                        value={search}
                                        onChange={(event) =>
                                            handleSearch(event.target.value)
                                        }
                                        placeholder="Search products or SKU..."
                                        className="h-10 w-full rounded-lg border border-[#e8e6de] bg-[#fdfcf8] pl-9 pr-3 text-sm text-[#25291f] outline-none transition placeholder:text-[#aaa99f] focus:border-[#858b75]"
                                    />
                                </div>

                                {/* Product status */}
                                <select
                                    value={productStatus}
                                    onChange={(event) =>
                                        handleProductStatus(event.target.value)
                                    }
                                    className="h-10 rounded-lg border border-[#e8e6de] bg-[#fdfcf8] px-3 text-sm text-[#55584d] outline-none focus:border-[#858b75]"
                                >
                                    <option value="">All product statuses</option>
                                    <option value="ACTIVE">Active</option>
                                    <option value="DRAFT">Draft</option>
                                    <option value="ARCHIVED">Archived</option>
                                </select>

                                {/* Gender */}
                                <select
                                    value={gender}
                                    onChange={(event) =>
                                        handleGender(event.target.value)
                                    }
                                    className="h-10 rounded-lg border border-[#e8e6de] bg-[#fdfcf8] px-3 text-sm text-[#55584d] outline-none focus:border-[#858b75]"
                                >
                                    <option value="">All genders</option>
                                    <option value="MEN">Men</option>
                                    <option value="WOMEN">Women</option>
                                    <option value="UNISEX">Unisex</option>
                                </select>
                            </div>
                        </div>

                        {/* Sorting */}
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                            <span className="text-xs font-medium text-[#85867b]">
                                SORT BY
                            </span>

                            <select
                                value={sortBy}
                                onChange={(event) =>
                                    handleSortBy(event.target.value)
                                }
                                className="h-9 rounded-lg border border-[#e8e6de] bg-[#fdfcf8] px-3 text-sm text-[#55584d] outline-none focus:border-[#858b75]"
                            >
                                <option value="updatedAt">Last updated</option>
                                <option value="productName">Product name</option>
                                <option value="quantity">Stock quantity</option>
                            </select>

                            <button
                                type="button"
                                onClick={toggleSortOrder}
                                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e8e6de] px-3 text-sm text-[#55584d] transition hover:bg-[#f1f0e9]"
                            >
                                {sortOrder === "asc" ? (
                                    <>
                                        <ArrowUp size={14} />
                                        Ascending
                                    </>
                                ) : (
                                    <>
                                        <ArrowDown size={14} />
                                        Descending
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="m-5 flex flex-col gap-3 rounded-lg border border-[#e8c9c3] bg-[#fbf1ef] p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3 text-sm text-[#9a493e]">
                                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                                <p>{error}</p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setReloadKey((key) => key + 1)}
                                className="self-start text-sm font-medium text-[#8c4037] underline underline-offset-4"
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    {/* Loading */}
                    {loading && !error && (
                        <div className="p-5 sm:p-6">
                            <InventorySkeleton />
                        </div>
                    )}

                    {/* Empty */}
                    {!loading && !error && inventory.length === 0 && (
                        <div className="flex flex-col items-center px-5 py-16 text-center">
                            <div className="rounded-full bg-[#f1f0e9] p-4 text-[#85867b]">
                                <Package size={24} />
                            </div>

                            <h3 className="mt-4 font-serif text-xl text-[#25291f]">
                                No inventory found
                            </h3>

                            <p className="mt-2 max-w-sm text-sm text-[#85867b]">
                                No inventory records match your current search
                                or filters.
                            </p>

                            {(search || productStatus || gender) && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearch("");
                                        setProductStatus("");
                                        setGender("");
                                        setPage(1);
                                    }}
                                    className="mt-4 text-sm font-medium text-[#505a43] underline underline-offset-4"
                                >
                                    Clear filters
                                </button>
                            )}
                        </div>
                    )}

                    {/* Desktop table */}
                    {!loading && !error && inventory.length > 0 && (
                        <>
                            <div className="hidden overflow-x-auto lg:block">
                                <table className="w-full min-w-[1050px] border-collapse text-left">
                                    <thead>
                                        <tr className="border-b border-[#eeece5] bg-[#faf9f5] text-[11px] font-medium tracking-[0.08em] text-[#85867b]">
                                            <th className="px-6 py-4">PRODUCT</th>
                                            <th className="px-4 py-4">VARIANT</th>
                                            <th className="px-4 py-4">PRICE</th>
                                            <th className="px-4 py-4">QUANTITY</th>
                                            <th className="px-4 py-4">AVAILABLE</th>
                                            <th className="px-4 py-4">STATUS</th>
                                            <th className="px-4 py-4">UPDATED</th>
                                            <th className="px-6 py-4"> </th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {inventory.map((item) => (
                                            <tr
                                                key={item.id}
                                                className="border-b border-[#eeece5] last:border-0 transition hover:bg-[#faf9f5]"
                                            >
                                                <td className="px-6 py-5">
                                                    <p className="max-w-[250px] truncate text-sm font-medium text-[#303429]">
                                                        {item.variant.product.name}
                                                    </p>
                                                    <p className="mt-1 text-xs text-[#929287]">
                                                        {item.variant.product.category?.name ?? "Uncategorized"}
                                                    </p>
                                                    <p className="mt-1 text-[11px] text-[#aaa99f]">
                                                        {item.variant.sku}
                                                    </p>
                                                </td>

                                                <td className="px-4 py-5">
                                                    <div className="flex items-center gap-2">
                                                        {item.variant.color && (
                                                            <span
                                                                className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                                                                style={{
                                                                    backgroundColor:
                                                                        item.variant.color.hexCode,
                                                                }}
                                                                title={item.variant.color.name}
                                                            />
                                                        )}
                                                        <div className="text-xs text-[#55584d]">
                                                            <p>
                                                                {item.variant.size?.name ?? "No size"}
                                                            </p>
                                                            <p className="mt-1 text-[#929287]">
                                                                {item.variant.color?.name ?? "No color"}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-4 py-5 text-sm text-[#55584d]">
                                                    {formatPrice(item.variant.price)}
                                                </td>

                                                <td className="px-4 py-5">
                                                    <p className="text-sm font-medium tabular-nums text-[#303429]">
                                                        {formatNumber(item.quantity)}
                                                    </p>
                                                    <p className="mt-1 text-xs text-[#929287]">
                                                        {formatNumber(item.reservedQuantity)} reserved
                                                    </p>
                                                </td>

                                                <td className="px-4 py-5">
                                                    <p className="text-sm font-medium tabular-nums text-[#303429]">
                                                        {formatNumber(item.availableQuantity)}
                                                    </p>
                                                    <p className="mt-1 text-xs text-[#929287]">
                                                        Threshold: {formatNumber(item.lowStockThreshold)}
                                                    </p>
                                                </td>

                                                <td className="px-4 py-5">
                                                    <StockBadge status={item.stockStatus} />
                                                </td>

                                                <td className="px-4 py-5 text-xs text-[#85867b]">
                                                    {formatDate(item.updatedAt)}
                                                </td>

                                                <td className="px-6 py-5 text-right">
                                                    <Link
                                                        href={`/admin/products/${item.variant.product.id}`}
                                                        className="whitespace-nowrap text-xs font-medium text-[#59604d] underline underline-offset-4 transition hover:text-[#25291f]"
                                                    >
                                                        View product
                                                    </Link>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Mobile / tablet cards */}
                            <div className="divide-y divide-[#eeece5] lg:hidden">
                                {inventory.map((item) => (
                                    <div key={item.id} className="space-y-4 p-5">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-[#303429]">
                                                    {item.variant.product.name}
                                                </p>
                                                <p className="mt-1 text-xs text-[#929287]">
                                                    {item.variant.sku}
                                                </p>
                                            </div>

                                            <StockBadge status={item.stockStatus} />
                                        </div>

                                        <div className="flex items-center gap-2 text-xs text-[#77796e]">
                                            {item.variant.color && (
                                                <span
                                                    className="h-3.5 w-3.5 rounded-full border border-black/10"
                                                    style={{
                                                        backgroundColor:
                                                            item.variant.color.hexCode,
                                                    }}
                                                />
                                            )}
                                            <span>
                                                {item.variant.size?.name ?? "No size"}
                                                {" · "}
                                                {item.variant.color?.name ?? "No color"}
                                            </span>
                                            <span className="ml-auto">
                                                {formatPrice(item.variant.price)}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-3 gap-3 rounded-lg bg-[#f8f7f2] p-3">
                                            <div>
                                                <p className="text-[10px] text-[#929287]">
                                                    TOTAL
                                                </p>
                                                <p className="mt-1 text-sm font-medium tabular-nums text-[#303429]">
                                                    {formatNumber(item.quantity)}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-[#929287]">
                                                    RESERVED
                                                </p>
                                                <p className="mt-1 text-sm font-medium tabular-nums text-[#303429]">
                                                    {formatNumber(item.reservedQuantity)}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-[#929287]">
                                                    AVAILABLE
                                                </p>
                                                <p className="mt-1 text-sm font-medium tabular-nums text-[#303429]">
                                                    {formatNumber(item.availableQuantity)}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-3">
                                            <p className="text-xs text-[#929287]">
                                                Updated {formatDate(item.updatedAt)}
                                            </p>
                                            <Link
                                                href={`/admin/products/${item.variant.product.id}`}
                                                className="text-xs font-medium text-[#59604d] underline underline-offset-4"
                                            >
                                                View product
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}

                    {/* Pagination */}
                    {!loading && !error && pagination && pagination.totalPages > 0 && (
                        <div className="flex flex-col gap-3 border-t border-[#eeece5] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                            <p className="text-xs text-[#85867b]">
                                Showing{" "}
                                <span className="font-medium text-[#55584d]">
                                    {formatNumber((pagination.page - 1) * pagination.limit + 1)}
                                </span>
                                {" "}to{" "}
                                <span className="font-medium text-[#55584d]">
                                    {formatNumber(
                                        Math.min(
                                            pagination.page * pagination.limit,
                                            pagination.totalRecords
                                        )
                                    )}
                                </span>
                                {" "}of{" "}
                                <span className="font-medium text-[#55584d]">
                                    {formatNumber(pagination.totalRecords)}
                                </span>
                                {" "}records
                            </p>

                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    disabled={!pagination.hasPreviousPage}
                                    onClick={() => setPage((current) => current - 1)}
                                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#e8e6de] px-3 text-xs font-medium text-[#55584d] transition hover:bg-[#f1f0e9] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <ChevronLeft size={15} />
                                    Previous
                                </button>

                                <span className="px-2 text-xs tabular-nums text-[#77796e]">
                                    {pagination.page} / {pagination.totalPages}
                                </span>

                                <button
                                    type="button"
                                    disabled={!pagination.hasNextPage}
                                    onClick={() => setPage((current) => current + 1)}
                                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#e8e6de] px-3 text-xs font-medium text-[#55584d] transition hover:bg-[#f1f0e9] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                    <ChevronRight size={15} />
                                </button>
                            </div>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
