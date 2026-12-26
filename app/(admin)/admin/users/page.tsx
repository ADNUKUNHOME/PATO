
"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";

import { authClient } from "@/lib/auth-client";

type Customer = {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    image: string | null;
    phone: string | null;
    phoneVerified: boolean;
    role: "customer" | "admin" | "super_admin";
    banned: boolean;
    createdAt: string;
    updatedAt: string;
};

type Address = {
    id: string;
    label: string | null;
    fullName: string;
    phone: string;
    alternatePhone: string | null;
    addressLine1: string;
    addressLine2: string | null;
    landmark: string | null;
    city: string;
    state: string;
    postalCode: string;
    countryCode: string;
    isDefault: boolean;
    createdAt: string;
    updatedAt: string;
};

type CustomerDetails = Customer & {
    addresses?: Address[];
    banReason?: string | null;
    banExpires?: string | null;
};

type Pagination = {
    page: number;
    limit: number;
    totalUsers: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
};

const inputClass =
    "w-full rounded-lg border border-[#D9D8CF] bg-white px-3.5 py-2.5 text-sm text-[#25291F] outline-none transition placeholder:text-[#99998F] focus:border-[#68734B] focus:ring-2 focus:ring-[#68734B]/10";

const buttonPrimary =
    "inline-flex items-center justify-center rounded-lg bg-[#263321] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#394832] disabled:cursor-not-allowed disabled:opacity-50";

const buttonSecondary =
    "inline-flex items-center justify-center rounded-lg border border-[#D9D8CF] bg-white px-4 py-2.5 text-sm font-medium text-[#3C4035] transition hover:bg-[#F4F3ED] disabled:cursor-not-allowed disabled:opacity-50";

function formatDate(value: string) {
    return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
    }).format(new Date(value));
}

function formatDateTime(value: string) {
    return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    }).format(new Date(value));
}

function getInitials(name: string) {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("");
}

async function getErrorMessage(response: Response) {
    try {
        const data = await response.json();
        return data.message || "Something went wrong. Please try again.";
    } catch {
        return "Something went wrong. Please try again.";
    }
}

export default function CustomersPage() {
    const { data: session } = authClient.useSession();

    const currentRole = (
        session?.user as { role?: string } | undefined
    )?.role;

    const isSuperAdmin = currentRole === "super_admin";

    const [customers, setCustomers] = useState<Customer[]>([]);
    const [pagination, setPagination] = useState<Pagination | null>(null);

    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    const [selectedCustomer, setSelectedCustomer] =
        useState<CustomerDetails | null>(null);

    const [isDetailLoading, setIsDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState("");

    const [actionLoading, setActionLoading] = useState(false);
    const [actionError, setActionError] = useState("");
    const [actionSuccess, setActionSuccess] = useState("");

    const [showBanForm, setShowBanForm] = useState(false);
    const [banReason, setBanReason] = useState("");
    const [banDuration, setBanDuration] = useState("permanent");

    // Fetch customers with server-side pagination and search.
    useEffect(() => {
        const controller = new AbortController();

        async function loadCustomers() {
            setIsLoading(true);
            setError("");

            try {
                const params = new URLSearchParams({
                    page: String(page),
                    limit: "10",
                    role: "customer",
                });

                if (search.trim()) {
                    params.set("search", search.trim());
                }

                const response = await fetch(
                    `/api/admin/users?${params.toString()}`,
                    {
                        method: "GET",
                        cache: "no-store",
                        signal: controller.signal,
                    },
                );

                if (!response.ok) {
                    throw new Error(await getErrorMessage(response));
                }

                const data = await response.json();

                setCustomers(data.users ?? []);
                setPagination(data.pagination ?? null);
            } catch (err) {
                if (err instanceof Error && err.name === "AbortError") {
                    return;
                }

                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load customers.",
                );
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        }

        const timeout = setTimeout(loadCustomers, 250);

        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [page, search, refreshKey]);

    const refreshCustomers = useCallback(() => {
        setRefreshKey((current) => current + 1);
    }, []);

    // Fetch the selected customer's complete profile.
    async function openCustomer(customer: Customer) {
        setSelectedCustomer(null);
        setDetailError("");
        setActionError("");
        setActionSuccess("");
        setShowBanForm(false);
        setIsDetailLoading(true);

        try {
            const response = await fetch(
                `/api/admin/users/${encodeURIComponent(customer.id)}`,
                {
                    method: "GET",
                    cache: "no-store",
                },
            );

            if (!response.ok) {
                throw new Error(await getErrorMessage(response));
            }

            const data = await response.json();
            setSelectedCustomer(data.user);
        } catch (err) {
            setDetailError(
                err instanceof Error
                    ? err.message
                    : "Unable to load customer details.",
            );
        } finally {
            setIsDetailLoading(false);
        }
    }

    function closeCustomer() {
        if (actionLoading) return;

        setSelectedCustomer(null);
        setShowBanForm(false);
        setActionError("");
        setActionSuccess("");
    }

    // Promote a customer to administrator.
    async function promoteCustomer() {
        if (!selectedCustomer || !isSuperAdmin) return;

        const confirmed = window.confirm(
            `Promote ${selectedCustomer.name} to Admin? They will receive administrator access.`,
        );

        if (!confirmed) return;

        setActionLoading(true);
        setActionError("");
        setActionSuccess("");

        try {
            const response = await fetch(
                `/api/admin/users/${encodeURIComponent(selectedCustomer.id)}/role`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        role: "admin",
                    }),
                },
            );

            if (!response.ok) {
                throw new Error(await getErrorMessage(response));
            }

            setActionSuccess("Customer successfully promoted to Admin.");

            refreshCustomers();

            setTimeout(() => {
                setSelectedCustomer(null);
            }, 700);
        } catch (err) {
            setActionError(
                err instanceof Error
                    ? err.message
                    : "Unable to update customer role.",
            );
        } finally {
            setActionLoading(false);
        }
    }

    // Ban or temporarily restrict a customer account.
    async function banCustomer(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!selectedCustomer || !isSuperAdmin) return;

        setActionLoading(true);
        setActionError("");
        setActionSuccess("");

        try {
            const body: {
                action: "ban";
                reason?: string;
                expiresInSeconds?: number;
            } = {
                action: "ban",
            };

            if (banReason.trim()) {
                body.reason = banReason.trim();
            }

            if (banDuration !== "permanent") {
                body.expiresInSeconds =
                    Number(banDuration) * 24 * 60 * 60;
            }

            const response = await fetch(
                `/api/admin/users/${encodeURIComponent(selectedCustomer.id)}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(body),
                },
            );

            if (!response.ok) {
                throw new Error(await getErrorMessage(response));
            }

            const data = await response.json();

            setSelectedCustomer((current) =>
                current
                    ? {
                        ...current,
                        ...data.user,
                    }
                    : current,
            );

            setShowBanForm(false);
            setBanReason("");
            setBanDuration("permanent");
            setActionSuccess("Customer account has been banned.");

            refreshCustomers();
        } catch (err) {
            setActionError(
                err instanceof Error
                    ? err.message
                    : "Unable to ban customer.",
            );
        } finally {
            setActionLoading(false);
        }
    }

    // Restore a banned customer account.
    async function unbanCustomer() {
        if (!selectedCustomer || !isSuperAdmin) return;

        const confirmed = window.confirm(
            `Unban ${selectedCustomer.name}'s account?`,
        );

        if (!confirmed) return;

        setActionLoading(true);
        setActionError("");
        setActionSuccess("");

        try {
            const response = await fetch(
                `/api/admin/users/${encodeURIComponent(selectedCustomer.id)}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        action: "unban",
                    }),
                },
            );

            if (!response.ok) {
                throw new Error(await getErrorMessage(response));
            }

            const data = await response.json();

            setSelectedCustomer((current) =>
                current
                    ? {
                        ...current,
                        ...data.user,
                    }
                    : current,
            );

            setActionSuccess("Customer account has been restored.");
            refreshCustomers();
        } catch (err) {
            setActionError(
                err instanceof Error
                    ? err.message
                    : "Unable to unban customer.",
            );
        } finally {
            setActionLoading(false);
        }
    }

    const totalCustomers = pagination?.totalUsers ?? 0;

    const startRecord =
        totalCustomers === 0 ? 0 : (page - 1) * 10 + 1;

    const endRecord = Math.min(page * 10, totalCustomers);

    return (
        <div className="min-h-screen bg-[#F6F5F0] text-[#25291F]">
            <div className="mx-auto max-w-375 px-4 py-7 sm:px-7 lg:px-9 lg:py-9">

                {/* Page heading */}
                <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div>
                        <p className="mb-2 text-[10px] font-semibold tracking-[0.22em] text-[#858A7D]">
                            MANAGEMENT / CUSTOMERS
                        </p>

                        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                            Customers
                        </h1>

                        <p className="mt-2 max-w-xl text-sm leading-6 text-[#77796F]">
                            View customer accounts, manage access and
                            keep track of your growing community.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={refreshCustomers}
                        disabled={isLoading}
                        className={buttonSecondary}
                    >
                        <span className="mr-2 text-base">↻</span>
                        Refresh
                    </button>
                </div>

                {/* Customer summary */}
                <div className="mb-7 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#E6E4DA] bg-white p-5">
                        <p className="text-xs font-medium tracking-wide text-[#858A7D]">
                            TOTAL CUSTOMERS
                        </p>

                        <div className="mt-3 flex items-end justify-between">
                            <p className="text-3xl font-semibold tabular-nums">
                                {pagination ? totalCustomers.toLocaleString("en-IN") : "—"}
                            </p>

                            <span className="rounded-lg bg-[#EEF0E8] px-3 py-1.5 text-xs font-medium text-[#536247]">
                                Registered accounts
                            </span>
                        </div>
                    </div>

                    <div className="rounded-xl border border-[#E6E4DA] bg-white p-5">
                        <p className="text-xs font-medium tracking-wide text-[#858A7D]">
                            CURRENT PAGE
                        </p>

                        <div className="mt-3 flex items-end justify-between">
                            <p className="text-3xl font-semibold tabular-nums">
                                {pagination
                                    ? `${pagination.page} / ${Math.max(pagination.totalPages, 1)}`
                                    : "—"}
                            </p>

                            <span className="rounded-lg bg-[#F3F0E7] px-3 py-1.5 text-xs font-medium text-[#81734B]">
                                {customers.length} displayed
                            </span>
                        </div>
                    </div>
                </div>

                {/* Customer table */}
                <div className="overflow-hidden rounded-xl border border-[#E6E4DA] bg-white">
                    <div className="flex flex-col gap-4 border-b border-[#EEEDE7] p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-base font-semibold">
                                All customers
                            </h2>
                            <p className="mt-1 text-xs text-[#858A7D]">
                                Search and manage registered customer accounts.
                            </p>
                        </div>

                        <div className="relative w-full sm:max-w-xs">
                            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929489]">
                                ⌕
                            </span>

                            <input
                                type="search"
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setPage(1);
                                }}
                                placeholder="Search name, email or phone..."
                                className={`${inputClass} pl-9`}
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="m-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-190 text-left">
                            <thead>
                                <tr className="border-b border-[#EEEDE7] bg-[#FAFAF7]">
                                    <th className="px-5 py-3.5 text-[10px] font-semibold tracking-[0.14em] text-[#858A7D]">
                                        CUSTOMER
                                    </th>
                                    <th className="px-5 py-3.5 text-[10px] font-semibold tracking-[0.14em] text-[#858A7D]">
                                        PHONE
                                    </th>
                                    <th className="px-5 py-3.5 text-[10px] font-semibold tracking-[0.14em] text-[#858A7D]">
                                        STATUS
                                    </th>
                                    <th className="px-5 py-3.5 text-[10px] font-semibold tracking-[0.14em] text-[#858A7D]">
                                        JOINED
                                    </th>
                                    <th className="px-5 py-3.5 text-right text-[10px] font-semibold tracking-[0.14em] text-[#858A7D]">
                                        DETAILS
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-[#F0EFE9]">
                                {isLoading ? (
                                    Array.from({ length: 5 }).map((_, index) => (
                                        <tr key={index}>
                                            <td colSpan={5} className="px-5 py-5">
                                                <div className="h-5 animate-pulse rounded bg-[#F1F0EA]" />
                                            </td>
                                        </tr>
                                    ))
                                ) : customers.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-5 py-16 text-center">
                                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F1F0EA] text-xl text-[#858A7D]">
                                                ♙
                                            </div>

                                            <p className="mt-4 text-sm font-medium">
                                                {search
                                                    ? "No matching customers found"
                                                    : "No customers yet"}
                                            </p>

                                            <p className="mt-1 text-xs text-[#929489]">
                                                {search
                                                    ? "Try another name, email or phone number."
                                                    : "Customer accounts will appear here when they register."}
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    customers.map((customer) => (
                                        <tr
                                            key={customer.id}
                                            className="transition-colors hover:bg-[#FAFAF7]"
                                        >
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    {customer.image ? (
                                                        <img
                                                            src={customer.image}
                                                            alt=""
                                                            className="h-10 w-10 rounded-full border border-[#EAE9E2] object-cover"
                                                        />
                                                    ) : (
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAECE3] text-xs font-semibold text-[#526048]">
                                                            {getInitials(customer.name)}
                                                        </div>
                                                    )}

                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium text-[#303329]">
                                                            {customer.name}
                                                        </p>

                                                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                                            <p className="max-w-60 truncate text-xs text-[#858A7D]">
                                                                {customer.email}
                                                            </p>

                                                            {customer.emailVerified && (
                                                                <span
                                                                    title="Email verified"
                                                                    className="text-[10px] font-semibold text-[#63794F]"
                                                                >
                                                                    ✓
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-5 py-4 text-sm text-[#64675D]">
                                                {customer.phone || "—"}
                                            </td>

                                            <td className="px-5 py-4">
                                                {customer.banned ? (
                                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCECE9] px-2.5 py-1 text-xs font-medium text-[#A34D3F]">
                                                        <span className="h-1.5 w-1.5 rounded-full bg-[#B85A4B]" />
                                                        Banned
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF2E9] px-2.5 py-1 text-xs font-medium text-[#526D45]">
                                                        <span className="h-1.5 w-1.5 rounded-full bg-[#718A60]" />
                                                        Active
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-5 py-4 text-sm text-[#77796F]">
                                                {formatDate(customer.createdAt)}
                                            </td>

                                            <td className="px-5 py-4 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => openCustomer(customer)}
                                                    className="rounded-lg border border-[#E2E1D9] px-3 py-2 text-xs font-medium text-[#454A3D] transition hover:border-[#A5A995] hover:bg-[#F5F5EF]"
                                                >
                                                    View details →
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div className="flex flex-col gap-3 border-t border-[#EEEDE7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-[#858A7D]">
                            Showing{" "}
                            <span className="font-medium text-[#42463B]">
                                {startRecord}–{endRecord}
                            </span>{" "}
                            of{" "}
                            <span className="font-medium text-[#42463B]">
                                {totalCustomers}
                            </span>{" "}
                            customers
                        </p>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setPage((current) => Math.max(1, current - 1))}
                                disabled={!pagination?.hasPreviousPage || isLoading}
                                className={buttonSecondary}
                            >
                                ← Previous
                            </button>

                            <span className="min-w-16 text-center text-xs font-medium tabular-nums text-[#64675D]">
                                {page} / {Math.max(pagination?.totalPages ?? 1, 1)}
                            </span>

                            <button
                                type="button"
                                onClick={() => setPage((current) => current + 1)}
                                disabled={!pagination?.hasNextPage || isLoading}
                                className={buttonSecondary}
                            >
                                Next →
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Customer details slide-over */}
            {(selectedCustomer || isDetailLoading || detailError) && (
                <div className="fixed inset-0 z-50 flex justify-end">
                    <button
                        type="button"
                        aria-label="Close customer details"
                        onClick={closeCustomer}
                        className="absolute inset-0 cursor-default bg-black/35 backdrop-blur-[2px]"
                    />

                    <aside className="relative flex h-full w-full max-w-xl flex-col border-l border-[#E6E4DA] bg-[#FAFAF7] shadow-2xl">
                        <div className="flex items-center justify-between border-b border-[#E6E4DA] bg-white px-6 py-5">
                            <div>
                                <p className="text-[10px] font-semibold tracking-[0.18em] text-[#858A7D]">
                                    CUSTOMER MANAGEMENT
                                </p>
                                <h2 className="mt-1 text-lg font-semibold">
                                    Customer details
                                </h2>
                            </div>

                            <button
                                type="button"
                                onClick={closeCustomer}
                                disabled={actionLoading}
                                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6E4DA] text-lg text-[#66695F] transition hover:bg-[#F3F2EC]"
                                aria-label="Close"
                            >
                                ×
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6">
                            {isDetailLoading ? (
                                <div className="space-y-4">
                                    <div className="h-20 animate-pulse rounded-xl bg-[#ECEBE4]" />
                                    <div className="h-36 animate-pulse rounded-xl bg-[#ECEBE4]" />
                                    <div className="h-36 animate-pulse rounded-xl bg-[#ECEBE4]" />
                                </div>
                            ) : detailError ? (
                                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                                    {detailError}
                                </div>
                            ) : selectedCustomer ? (
                                <div className="space-y-6">
                                    {/* Profile */}
                                    <section className="rounded-xl border border-[#E6E4DA] bg-white p-5">
                                        <div className="flex items-center gap-4">
                                            {selectedCustomer.image ? (
                                                <img
                                                    src={selectedCustomer.image}
                                                    alt=""
                                                    className="h-16 w-16 rounded-full border border-[#EAE9E2] object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#EAECE3] text-lg font-semibold text-[#526048]">
                                                    {getInitials(selectedCustomer.name)}
                                                </div>
                                            )}

                                            <div className="min-w-0 flex-1">
                                                <h3 className="truncate text-lg font-semibold">
                                                    {selectedCustomer.name}
                                                </h3>

                                                <p className="mt-1 truncate text-sm text-[#858A7D]">
                                                    {selectedCustomer.email}
                                                </p>

                                                <div className="mt-2">
                                                    {selectedCustomer.banned ? (
                                                        <span className="rounded-full bg-[#FCECE9] px-2.5 py-1 text-xs font-medium text-[#A34D3F]">
                                                            Banned account
                                                        </span>
                                                    ) : (
                                                        <span className="rounded-full bg-[#EDF2E9] px-2.5 py-1 text-xs font-medium text-[#526D45]">
                                                            Active account
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </section>

                                    {/* Contact information */}
                                    <section className="rounded-xl border border-[#E6E4DA] bg-white p-5">
                                        <h3 className="mb-4 text-sm font-semibold">
                                            Contact information
                                        </h3>

                                        <div className="space-y-4">
                                            <div>
                                                <p className="text-[10px] font-semibold tracking-wide text-[#929489]">
                                                    EMAIL ADDRESS
                                                </p>
                                                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                                                    <span className="break-all">
                                                        {selectedCustomer.email}
                                                    </span>
                                                    <span className={`text-xs ${selectedCustomer.emailVerified ? "text-[#63794F]" : "text-[#A17A42]"}`}>
                                                        {selectedCustomer.emailVerified ? "Verified" : "Not verified"}
                                                    </span>
                                                </div>
                                            </div>

                                            <div>
                                                <p className="text-[10px] font-semibold tracking-wide text-[#929489]">
                                                    PHONE NUMBER
                                                </p>
                                                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                                                    <span>
                                                        {selectedCustomer.phone || "Not provided"}
                                                    </span>
                                                    {selectedCustomer.phone && (
                                                        <span className={`text-xs ${selectedCustomer.phoneVerified ? "text-[#63794F]" : "text-[#A17A42]"}`}>
                                                            {selectedCustomer.phoneVerified ? "Verified" : "Not verified"}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </section>

                                    {/* Account information */}
                                    <section className="rounded-xl border border-[#E6E4DA] bg-white p-5">
                                        <h3 className="mb-4 text-sm font-semibold">
                                            Account information
                                        </h3>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <p className="text-[10px] font-semibold tracking-wide text-[#929489]">
                                                    ACCOUNT TYPE
                                                </p>
                                                <p className="mt-1 text-sm capitalize">
                                                    {selectedCustomer.role.replace("_", " ")}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-[10px] font-semibold tracking-wide text-[#929489]">
                                                    ACCOUNT STATUS
                                                </p>
                                                <p className="mt-1 text-sm">
                                                    {selectedCustomer.banned ? "Banned" : "Active"}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-[10px] font-semibold tracking-wide text-[#929489]">
                                                    REGISTERED
                                                </p>
                                                <p className="mt-1 text-sm">
                                                    {formatDateTime(selectedCustomer.createdAt)}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-[10px] font-semibold tracking-wide text-[#929489]">
                                                    LAST UPDATED
                                                </p>
                                                <p className="mt-1 text-sm">
                                                    {formatDateTime(selectedCustomer.updatedAt)}
                                                </p>
                                            </div>
                                        </div>
                                    </section>

                                    {/* Ban information */}
                                    {selectedCustomer.banned && (
                                        <section className="rounded-xl border border-[#EFD4CE] bg-[#FFF8F6] p-5">
                                            <h3 className="text-sm font-semibold text-[#9C4D40]">
                                                Account restriction
                                            </h3>

                                            {selectedCustomer.banReason && (
                                                <p className="mt-3 text-sm text-[#76564F]">
                                                    {selectedCustomer.banReason}
                                                </p>
                                            )}

                                            <p className="mt-2 text-xs text-[#987A72]">
                                                {selectedCustomer.banExpires
                                                    ? `Ban expires: ${formatDateTime(selectedCustomer.banExpires)}`
                                                    : "No expiry date recorded."}
                                            </p>
                                        </section>
                                    )}

                                    {/* Saved addresses: only returned by API for super admins */}
                                    {selectedCustomer.addresses && (
                                        <section className="rounded-xl border border-[#E6E4DA] bg-white p-5">
                                            <div className="mb-4 flex items-center justify-between">
                                                <h3 className="text-sm font-semibold">
                                                    Saved addresses
                                                </h3>

                                                <span className="text-xs text-[#858A7D]">
                                                    {selectedCustomer.addresses.length} addresses
                                                </span>
                                            </div>

                                            {selectedCustomer.addresses.length === 0 ? (
                                                <p className="text-sm text-[#858A7D]">
                                                    This customer has no saved addresses.
                                                </p>
                                            ) : (
                                                <div className="space-y-3">
                                                    {selectedCustomer.addresses.map((address) => (
                                                        <div
                                                            key={address.id}
                                                            className="rounded-lg border border-[#EEEDE7] p-4"
                                                        >
                                                            <div className="mb-2 flex flex-wrap items-center gap-2">
                                                                <p className="text-sm font-semibold">
                                                                    {address.label || "Address"}
                                                                </p>

                                                                {address.isDefault && (
                                                                    <span className="rounded-full bg-[#EDF2E9] px-2 py-0.5 text-[10px] font-medium text-[#526D45]">
                                                                        Default
                                                                    </span>
                                                                )}
                                                            </div>

                                                            <p className="text-sm font-medium">
                                                                {address.fullName}
                                                            </p>

                                                            <p className="mt-1 text-sm leading-6 text-[#6F7268]">
                                                                {address.addressLine1}
                                                                {address.addressLine2 && `, ${address.addressLine2}`}
                                                                {address.landmark && `, ${address.landmark}`}
                                                                <br />
                                                                {address.city}, {address.state} - {address.postalCode}
                                                                <br />
                                                                {address.countryCode}
                                                            </p>

                                                            <p className="mt-2 text-xs text-[#858A7D]">
                                                                Phone: {address.phone}
                                                                {address.alternatePhone && ` · Alternate: ${address.alternatePhone}`}
                                                            </p>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </section>
                                    )}

                                    {/* Admin actions */}
                                    {isSuperAdmin && (
                                        <section className="rounded-xl border border-[#E6E4DA] bg-white p-5">
                                            <h3 className="text-sm font-semibold">
                                                Account actions
                                            </h3>

                                            <p className="mt-1 text-xs leading-5 text-[#858A7D]">
                                                These actions affect the customer's account access.
                                            </p>

                                            {actionError && (
                                                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
                                                    {actionError}
                                                </div>
                                            )}

                                            {actionSuccess && (
                                                <div className="mt-4 rounded-lg border border-[#DCE7D4] bg-[#F1F6ED] px-3 py-2.5 text-xs text-[#526D45]">
                                                    {actionSuccess}
                                                </div>
                                            )}

                                            <div className="mt-5 space-y-3">
                                                {selectedCustomer.role === "customer" && (
                                                    <button
                                                        type="button"
                                                        onClick={promoteCustomer}
                                                        disabled={actionLoading}
                                                        className="w-full rounded-lg border border-[#D8DDCE] bg-[#F3F6EF] px-4 py-3 text-left transition hover:bg-[#EAF0E4] disabled:opacity-50"
                                                    >
                                                        <span className="block text-sm font-medium text-[#45563B]">
                                                            Promote to Admin
                                                        </span>
                                                        <span className="mt-1 block text-xs text-[#77836C]">
                                                            Grant this account administrator access.
                                                        </span>
                                                    </button>
                                                )}

                                                {!selectedCustomer.banned ? (
                                                    <>
                                                        {!showBanForm ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setShowBanForm(true);
                                                                    setActionError("");
                                                                    setActionSuccess("");
                                                                }}
                                                                disabled={actionLoading}
                                                                className="w-full rounded-lg border border-[#EBD7D2] bg-[#FFF8F6] px-4 py-3 text-left transition hover:bg-[#FCEFEB] disabled:opacity-50"
                                                            >
                                                                <span className="block text-sm font-medium text-[#9C4D40]">
                                                                    Ban account
                                                                </span>
                                                                <span className="mt-1 block text-xs text-[#A4776E]">
                                                                    Restrict this account from accessing the store.
                                                                </span>
                                                            </button>
                                                        ) : (
                                                            <form
                                                                onSubmit={banCustomer}
                                                                className="space-y-4 rounded-lg border border-[#EBD7D2] bg-[#FFF8F6] p-4"
                                                            >
                                                                <div>
                                                                    <label className="mb-1.5 block text-xs font-medium text-[#76564F]">
                                                                        Reason (optional)
                                                                    </label>

                                                                    <textarea
                                                                        value={banReason}
                                                                        onChange={(event) => setBanReason(event.target.value)}
                                                                        maxLength={500}
                                                                        rows={3}
                                                                        placeholder="Enter a reason for this restriction..."
                                                                        className={inputClass}
                                                                    />
                                                                </div>

                                                                <div>
                                                                    <label className="mb-1.5 block text-xs font-medium text-[#76564F]">
                                                                        Ban duration
                                                                    </label>

                                                                    <select
                                                                        value={banDuration}
                                                                        onChange={(event) => setBanDuration(event.target.value)}
                                                                        className={inputClass}
                                                                    >
                                                                        <option value="permanent">
                                                                            Permanent
                                                                        </option>
                                                                        <option value="1">1 day</option>
                                                                        <option value="7">7 days</option>
                                                                        <option value="30">30 days</option>
                                                                        <option value="90">90 days</option>
                                                                        <option value="365">1 year</option>
                                                                    </select>
                                                                </div>

                                                                <div className="flex gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setShowBanForm(false)}
                                                                        disabled={actionLoading}
                                                                        className={`${buttonSecondary} flex-1`}
                                                                    >
                                                                        Cancel
                                                                    </button>

                                                                    <button
                                                                        type="submit"
                                                                        disabled={actionLoading}
                                                                        className="flex-1 rounded-lg bg-[#A34D3F] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#8F4035] disabled:opacity-50"
                                                                    >
                                                                        {actionLoading ? "Processing..." : "Confirm ban"}
                                                                    </button>
                                                                </div>
                                                            </form>
                                                        )}
                                                    </>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={unbanCustomer}
                                                        disabled={actionLoading}
                                                        className="w-full rounded-lg border border-[#D8DDCE] bg-[#F3F6EF] px-4 py-3 text-left transition hover:bg-[#EAF0E4] disabled:opacity-50"
                                                    >
                                                        <span className="block text-sm font-medium text-[#45563B]">
                                                            Unban account
                                                        </span>
                                                        <span className="mt-1 block text-xs text-[#77836C]">
                                                            Restore this customer's account access.
                                                        </span>
                                                    </button>
                                                )}
                                            </div>
                                        </section>
                                    )}
                                </div>
                            ) : null}
                        </div>

                        <div className="border-t border-[#E6E4DA] bg-white px-6 py-4">
                            <button
                                type="button"
                                onClick={closeCustomer}
                                disabled={actionLoading}
                                className={`${buttonSecondary} w-full`}
                            >
                                Close details
                            </button>
                        </div>
                    </aside>
                </div>
            )}
        </div>
    );
}
