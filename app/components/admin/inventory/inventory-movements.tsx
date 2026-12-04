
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
    RefreshCw,
    Search,
} from "lucide-react";

type MovementType = "STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT" | "RETURN";

type Movement = {
    id: string;
    type: MovementType;
    quantity: number;
    reason: string | null;
    referenceType: string | null;
    referenceId: string | null;
    createdAt: string;
    inventory: {
        id: string;
        variant: {
            id: string;
            sku: string;
            price: string;
            isActive: boolean;
            product: {
                id: string;
                name: string;
                slug: string;
                status: "DRAFT" | "ACTIVE" | "ARCHIVED";
                gender: "MEN" | "WOMEN" | "UNISEX";
            };
            size: { name: string; code: string } | null;
            color: { name: string; hexCode: string } | null;
        };
    };
    createdBy: {
        id: string;
        name: string | null;
    } | null;
};

type Pagination = {
    page: number;
    limit: number;
    totalRecords: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
};

type MovementResponse = {
    message: string;
    movements: Movement[];
    pagination: Pagination;
};

const PAGE_SIZE = 20;

const MOVEMENT_STYLES: Record<MovementType, string> = {
    STOCK_IN: "bg-[#e9efe7] text-[#3d6845]",
    STOCK_OUT: "bg-[#f4e7e4] text-[#a34c40]",
    RETURN: "bg-[#e9efe7] text-[#3d6845]",
    ADJUSTMENT: "bg-[#f5eedc] text-[#92702b]",
};

const MOVEMENT_LABELS: Record<MovementType, string> = {
    STOCK_IN: "Stock in",
    STOCK_OUT: "Stock out",
    RETURN: "Return",
    ADJUSTMENT: "Adjustment",
};

function formatNumber(value: number) {
    return new Intl.NumberFormat("en-IN").format(value);
}

function formatDate(value: string) {
    return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    }).format(new Date(value));
}

function MovementBadge({ type }: { type: MovementType }) {
    return (
        <span
            className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${MOVEMENT_STYLES[type]}`}
        >
            {MOVEMENT_LABELS[type]}
        </span>
    );
}

function MovementSkeleton() {
    return (
        <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, index) => (
                <div
                    key={index}
                    className="h-20 animate-pulse rounded-lg bg-[#eeece5]"
                />
            ))}
        </div>
    );
}

function QuantityChange({ quantity }: { quantity: number }) {
    const isIncrease = quantity > 0;
    const isDecrease = quantity < 0;

    return (
        <span
            className={`inline-flex items-center gap-1 text-sm font-semibold tabular-nums ${isIncrease
                ? "text-[#3d6845]"
                : isDecrease
                    ? "text-[#a34c40]"
                    : "text-[#77796e]"
                }`}
        >
            {isIncrease && <ArrowUp size={14} />}
            {isDecrease && <ArrowDown size={14} />}
            {quantity > 0 ? "+" : ""}
            {formatNumber(quantity)}
        </span>
    );
}

export function InventoryMovements() {
    const [movements, setMovements] = useState<Movement[]>([]);
    const [pagination, setPagination] = useState<Pagination | null>(null);

    const [search, setSearch] = useState("");
    const [type, setType] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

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
                });

                if (search.trim()) params.set("search", search.trim());
                if (type) params.set("type", type);
                if (startDate) params.set("startDate", startDate);
                if (endDate) params.set("endDate", endDate);

                const response = await fetch(
                    `/api/admin/inventory/movements?${params.toString()}`,
                    {
                        method: "GET",
                        cache: "no-store",
                        signal: controller.signal,
                    }
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Unable to retrieve inventory movements."
                    );
                }

                const data = result as MovementResponse;

                setMovements(data.movements);
                setPagination(data.pagination);
            } catch (err) {
                if (err instanceof Error && err.name === "AbortError") {
                    return;
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : "Something went wrong while loading movement history."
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
    }, [page, search, type, startDate, endDate, reloadKey]);

    function clearFilters() {
        setSearch("");
        setType("");
        setStartDate("");
        setEndDate("");
        setPage(1);
    }

    const hasFilters = Boolean(search || type || startDate || endDate);

    return (
        <div className="min-h-screen bg-[#f8f7f2] px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-375 space-y-7">
                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-medium tracking-[0.2em] text-[#85867b]">
                            CATALOG / INVENTORY
                        </p>

                        <h1 className="mt-2 font-serif text-3xl text-[#25291f] sm:text-4xl">
                            Movement history
                        </h1>

                        <p className="mt-2 text-sm text-[#85867b]">
                            Review stock changes and inventory activity.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Link
                            href="/admin/inventory"
                            className="inline-flex h-10 items-center justify-center rounded-lg border border-[#deddd4] bg-[#fdfcf8] px-4 text-sm font-medium text-[#424638] transition hover:bg-[#f1f0e9]"
                        >
                            Stock overview
                        </Link>

                        <button
                            type="button"
                            onClick={() => setReloadKey((key) => key + 1)}
                            disabled={loading}
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#deddd4] bg-[#fdfcf8] px-4 text-sm font-medium text-[#424638] transition hover:bg-[#f1f0e9] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <RefreshCw
                                size={15}
                                className={loading ? "animate-spin" : ""}
                            />
                            Refresh
                        </button>
                    </div>
                </div>

                {/* Movement records */}
                <section className="overflow-hidden rounded-xl border border-[#e8e6de] bg-[#fdfcf8]">
                    <div className="border-b border-[#eeece5] p-5 sm:p-6">
                        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
                            <div>
                                <h2 className="font-serif text-xl text-[#25291f]">
                                    Stock activity
                                </h2>
                                <p className="mt-1 text-sm text-[#85867b]">
                                    {pagination
                                        ? `${formatNumber(pagination.totalRecords)} movement records`
                                        : "Loading movement records..."}
                                </p>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                                {/* Search */}
                                <div className="relative sm:col-span-2 xl:col-span-1">
                                    <Search
                                        size={16}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#85867b]"
                                    />
                                    <input
                                        type="search"
                                        value={search}
                                        onChange={(event) => {
                                            setSearch(event.target.value);
                                            setPage(1);
                                        }}
                                        placeholder="Search product, SKU, reason..."
                                        className="h-10 w-full rounded-lg border border-[#e8e6de] bg-[#fdfcf8] pl-9 pr-3 text-sm text-[#25291f] outline-none transition placeholder:text-[#aaa99f] focus:border-[#858b75]"
                                    />
                                </div>

                                {/* Movement type */}
                                <select
                                    value={type}
                                    onChange={(event) => {
                                        setType(event.target.value);
                                        setPage(1);
                                    }}
                                    className="h-10 rounded-lg border border-[#e8e6de] bg-[#fdfcf8] px-3 text-sm text-[#55584d] outline-none focus:border-[#858b75]"
                                >
                                    <option value="">All movement types</option>
                                    <option value="STOCK_IN">Stock in</option>
                                    <option value="STOCK_OUT">Stock out</option>
                                    <option value="RETURN">Return</option>
                                    <option value="ADJUSTMENT">Adjustment</option>
                                </select>

                                {/* Start date */}
                                <input
                                    type="date"
                                    aria-label="Start date"
                                    value={startDate}
                                    max={endDate || undefined}
                                    onChange={(event) => {
                                        setStartDate(event.target.value);
                                        setPage(1);
                                    }}
                                    className="h-10 min-w-0 rounded-lg border border-[#e8e6de] bg-[#fdfcf8] px-3 text-sm text-[#55584d] outline-none focus:border-[#858b75]"
                                />

                                {/* End date */}
                                <input
                                    type="date"
                                    aria-label="End date"
                                    value={endDate}
                                    min={startDate || undefined}
                                    onChange={(event) => {
                                        setEndDate(event.target.value);
                                        setPage(1);
                                    }}
                                    className="h-10 min-w-0 rounded-lg border border-[#e8e6de] bg-[#fdfcf8] px-3 text-sm text-[#55584d] outline-none focus:border-[#858b75]"
                                />
                            </div>
                        </div>

                        {hasFilters && (
                            <div className="mt-4 flex items-center justify-between gap-3">
                                <p className="text-xs text-[#85867b]">
                                    Filtered movement records
                                </p>
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="text-xs font-medium text-[#505a43] underline underline-offset-4"
                                >
                                    Clear filters
                                </button>
                            </div>
                        )}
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
                    {loading && !error && <MovementSkeleton />}

                    {/* Empty */}
                    {!loading && !error && movements.length === 0 && (
                        <div className="flex flex-col items-center px-5 py-16 text-center">
                            <div className="rounded-full bg-[#f1f0e9] p-4 text-[#85867b]">
                                <ClipboardList size={24} />
                            </div>

                            <h3 className="mt-4 font-serif text-xl text-[#25291f]">
                                No movements found
                            </h3>

                            <p className="mt-2 max-w-sm text-sm text-[#85867b]">
                                No stock activity matches your current search or filters.
                            </p>

                            {hasFilters && (
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="mt-4 text-sm font-medium text-[#505a43] underline underline-offset-4"
                                >
                                    Clear filters
                                </button>
                            )}
                        </div>
                    )}

                    {/* Desktop table */}
                    {!loading && !error && movements.length > 0 && (
                        <>
                            <div className="hidden overflow-x-auto lg:block">
                                <table className="w-full min-w-275 border-collapse text-left">
                                    <thead>
                                        <tr className="border-b border-[#eeece5] bg-[#faf9f5] text-[11px] font-medium tracking-[0.08em] text-[#85867b]">
                                            <th className="px-6 py-4">PRODUCT</th>
                                            <th className="px-4 py-4">VARIANT</th>
                                            <th className="px-4 py-4">MOVEMENT</th>
                                            <th className="px-4 py-4">QUANTITY</th>
                                            <th className="px-4 py-4">REASON</th>
                                            <th className="px-4 py-4">PERFORMED BY</th>
                                            <th className="px-6 py-4">DATE</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {movements.map((movement) => {
                                            const variant = movement.inventory.variant;
                                            const product = variant.product;

                                            return (
                                                <tr
                                                    key={movement.id}
                                                    className="border-b border-[#eeece5] last:border-0 transition hover:bg-[#faf9f5]"
                                                >
                                                    <td className="px-6 py-5">
                                                        <Link
                                                            href={`/admin/products/${product.id}`}
                                                            className="max-w-60 truncate text-sm font-medium text-[#303429] transition hover:text-[#687653] hover:underline"
                                                        >
                                                            {product.name}
                                                        </Link>
                                                        <p className="mt-1 text-[11px] text-[#aaa99f]">
                                                            {variant.sku}
                                                        </p>
                                                    </td>

                                                    <td className="px-4 py-5">
                                                        <div className="flex items-center gap-2">
                                                            {variant.color && (
                                                                <span
                                                                    className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                                                                    style={{
                                                                        backgroundColor: variant.color.hexCode,
                                                                    }}
                                                                    title={variant.color.name}
                                                                />
                                                            )}
                                                            <div className="text-xs text-[#55584d]">
                                                                <p>{variant.size?.name ?? "No size"}</p>
                                                                <p className="mt-1 text-[#929287]">
                                                                    {variant.color?.name ?? "No color"}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td className="px-4 py-5">
                                                        <MovementBadge type={movement.type} />
                                                    </td>

                                                    <td className="px-4 py-5">
                                                        <QuantityChange quantity={movement.quantity} />
                                                    </td>

                                                    <td className="max-w-56 px-4 py-5 text-xs text-[#77796e]">
                                                        <p className="line-clamp-2">
                                                            {movement.reason || "—"}
                                                        </p>
                                                    </td>

                                                    <td className="px-4 py-5 text-xs text-[#55584d]">
                                                        {movement.createdBy?.name || "System"}
                                                    </td>

                                                    <td className="whitespace-nowrap px-6 py-5 text-xs text-[#85867b]">
                                                        {formatDate(movement.createdAt)}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Mobile / tablet cards */}
                            <div className="divide-y divide-[#eeece5] lg:hidden">
                                {movements.map((movement) => {
                                    const variant = movement.inventory.variant;
                                    const product = variant.product;

                                    return (
                                        <div key={movement.id} className="space-y-4 p-5">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <Link
                                                        href={`/admin/products/${product.id}`}
                                                        className="text-sm font-medium text-[#303429] hover:underline"
                                                    >
                                                        {product.name}
                                                    </Link>
                                                    <p className="mt-1 break-all text-xs text-[#929287]">
                                                        {variant.sku}
                                                    </p>
                                                </div>

                                                <MovementBadge type={movement.type} />
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#77796e]">
                                                {variant.color && (
                                                    <span
                                                        className="h-3.5 w-3.5 rounded-full border border-black/10"
                                                        style={{
                                                            backgroundColor: variant.color.hexCode,
                                                        }}
                                                    />
                                                )}
                                                <span>
                                                    {variant.size?.name ?? "No size"}
                                                    {" · "}
                                                    {variant.color?.name ?? "No color"}
                                                </span>
                                                <span className="ml-auto">
                                                    <QuantityChange quantity={movement.quantity} />
                                                </span>
                                            </div>

                                            <div className="rounded-lg bg-[#f8f7f2] p-3">
                                                <p className="text-[10px] font-medium tracking-wider text-[#929287]">
                                                    REASON
                                                </p>
                                                <p className="mt-1 text-sm text-[#55584d]">
                                                    {movement.reason || "No reason provided"}
                                                </p>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#85867b]">
                                                <span>
                                                    By {movement.createdBy?.name || "System"}
                                                </span>
                                                <span>{formatDate(movement.createdAt)}</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}

                    {/* Pagination */}
                    {!loading && !error && pagination && pagination.totalPages > 0 && (
                        <div className="flex flex-col gap-3 border-t border-[#eeece5] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                            <p className="text-xs text-[#85867b]">
                                Showing{" "}
                                <span className="font-medium text-[#55584d]">
                                    {(pagination.page - 1) * pagination.limit + 1}
                                </span>
                                {" "}to{" "}
                                <span className="font-medium text-[#55584d]">
                                    {Math.min(
                                        pagination.page * pagination.limit,
                                        pagination.totalRecords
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
