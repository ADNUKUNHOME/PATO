"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type SizeType = "LETTER" | "NUMERIC" | "ONE_SIZE" | "OTHER";
type Tab = "sizes" | "colors";

type Size = {
    id: string;
    name: string;
    code: string;
    type: SizeType;
    sortOrder: number;
    isActive: boolean;
    _count?: { variants: number };
};

type Color = {
    id: string;
    name: string;
    slug: string;
    hexCode: string | null;
    isActive: boolean;
    _count?: { variants: number };
};

type SizeForm = {
    name: string;
    code: string;
    type: SizeType;
    sortOrder: string;
    isActive: boolean;
};

type ColorForm = {
    name: string;
    slug: string;
    hexCode: string;
    isActive: boolean;
};

const emptySize: SizeForm = {
    name: "",
    code: "",
    type: "LETTER",
    sortOrder: "0",
    isActive: true,
};

const emptyColor: ColorForm = {
    name: "",
    slug: "",
    hexCode: "#68734B",
    isActive: true,
};

const inputClass =
    "w-full rounded-lg border border-[#E4E1D7] bg-white px-3.5 py-3 text-sm text-[#20251D] outline-none transition placeholder:text-[#A5A69D] focus:border-[#68734B] focus:ring-2 focus:ring-[#68734B]/10";

async function readResponse(response: Response) {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
}

function slugify(value: string) {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function Field({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <label className="block">
            <span className="mb-2 block text-xs font-medium uppercase tracking-[0.12em] text-[#777B70]">
                {label}
            </span>
            {children}
        </label>
    );
}

const sizeTypeLabels: Record<SizeType, string> = {
    LETTER: "Letter",
    NUMERIC: "Numeric",
    ONE_SIZE: "One size",
    OTHER: "Other",
};

export default function CatalogPage() {
    const [activeTab, setActiveTab] = useState<Tab>("sizes");
    const [sizes, setSizes] = useState<Size[]>([]);
    const [colors, setColors] = useState<Color[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [typeFilter, setTypeFilter] = useState("all");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingSize, setEditingSize] = useState<Size | null>(null);
    const [editingColor, setEditingColor] = useState<Color | null>(null);

    const [sizeForm, setSizeForm] = useState<SizeForm>(emptySize);
    const [colorForm, setColorForm] = useState<ColorForm>(emptyColor);

    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const loadCatalog = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const [sizeResponse, colorResponse] = await Promise.all([
                fetch("/api/admin/sizes", { cache: "no-store" }),
                fetch("/api/admin/colors", { cache: "no-store" }),
            ]);

            const [sizeData, colorData] = await Promise.all([
                readResponse(sizeResponse),
                readResponse(colorResponse),
            ]);

            setSizes(sizeData.sizes ?? []);
            setColors(colorData.colors ?? []);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load catalog options.",
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadCatalog();
    }, [loadCatalog]);

    const filteredSizes = useMemo(() => {
        const query = search.trim().toLowerCase();

        return sizes.filter((size) => {
            const matchesSearch =
                !query ||
                size.name.toLowerCase().includes(query) ||
                size.code.toLowerCase().includes(query);

            const matchesStatus =
                statusFilter === "all" ||
                (statusFilter === "active" && size.isActive) ||
                (statusFilter === "inactive" && !size.isActive);

            const matchesType =
                typeFilter === "all" || size.type === typeFilter;

            return matchesSearch && matchesStatus && matchesType;
        });
    }, [sizes, search, statusFilter, typeFilter]);

    const filteredColors = useMemo(() => {
        const query = search.trim().toLowerCase();

        return colors.filter((color) => {
            const matchesSearch =
                !query ||
                color.name.toLowerCase().includes(query) ||
                color.slug.toLowerCase().includes(query);

            const matchesStatus =
                statusFilter === "all" ||
                (statusFilter === "active" && color.isActive) ||
                (statusFilter === "inactive" && !color.isActive);

            return matchesSearch && matchesStatus;
        });
    }, [colors, search, statusFilter]);

    function openCreateSize() {
        setEditingSize(null);
        setEditingColor(null);
        setSizeForm(emptySize);
        setError("");
        setModalOpen(true);
    }

    function openEditSize(size: Size) {
        setEditingSize(size);
        setEditingColor(null);
        setSizeForm({
            name: size.name,
            code: size.code,
            type: size.type,
            sortOrder: String(size.sortOrder),
            isActive: size.isActive,
        });
        setError("");
        setModalOpen(true);
    }

    function openCreateColor() {
        setEditingSize(null);
        setEditingColor(null);
        setColorForm(emptyColor);
        setError("");
        setModalOpen(true);
    }

    function openEditColor(color: Color) {
        setEditingSize(null);
        setEditingColor(color);
        setColorForm({
            name: color.name,
            slug: color.slug,
            hexCode: color.hexCode ?? "",
            isActive: color.isActive,
        });
        setError("");
        setModalOpen(true);
    }

    async function saveSize(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSaving(true);
        setError("");
        setNotice("");

        try {
            const response = await fetch(
                editingSize
                    ? `/api/admin/sizes/${editingSize.id}`
                    : "/api/admin/sizes",
                {
                    method: editingSize ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        name: sizeForm.name.trim(),
                        code: sizeForm.code.trim().toUpperCase(),
                        type: sizeForm.type,
                        sortOrder: Number(sizeForm.sortOrder),
                        isActive: sizeForm.isActive,
                    }),
                },
            );

            await readResponse(response);

            setModalOpen(false);
            setNotice(
                editingSize
                    ? "Size updated successfully."
                    : "Size created successfully.",
            );
            await loadCatalog();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to save size.",
            );
        } finally {
            setSaving(false);
        }
    }

    async function saveColor(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSaving(true);
        setError("");
        setNotice("");

        try {
            const response = await fetch(
                editingColor
                    ? `/api/admin/colors/${editingColor.id}`
                    : "/api/admin/colors",
                {
                    method: editingColor ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        name: colorForm.name.trim(),
                        slug: colorForm.slug.trim(),
                        hexCode: colorForm.hexCode.trim() || (editingColor ? null : undefined),
                        isActive: colorForm.isActive,
                    }),
                },
            );

            await readResponse(response);

            setModalOpen(false);
            setNotice(
                editingColor
                    ? "Color updated successfully."
                    : "Color created successfully.",
            );
            await loadCatalog();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to save color.",
            );
        } finally {
            setSaving(false);
        }
    }

    async function toggleSizeStatus(size: Size) {
        setError("");
        setNotice("");

        try {
            await readResponse(
                await fetch(`/api/admin/sizes/${size.id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ isActive: !size.isActive }),
                }),
            );

            setNotice(
                `${size.name} is now ${size.isActive ? "inactive" : "active"}.`,
            );
            await loadCatalog();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to update size.",
            );
        }
    }

    async function toggleColorStatus(color: Color) {
        setError("");
        setNotice("");

        try {
            await readResponse(
                await fetch(`/api/admin/colors/${color.id}`, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ isActive: !color.isActive }),
                }),
            );

            setNotice(
                `${color.name} is now ${color.isActive ? "inactive" : "active"}.`,
            );
            await loadCatalog();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to update color.",
            );
        }
    }

    const isSizeTab = activeTab === "sizes";

    return (
        <main className="min-h-screen bg-[#F6F5F0] p-4 text-[#20251D] sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl">
                <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div>
                        <p className="mb-2 text-[10px] font-semibold tracking-[0.2em] text-[#858A7D]">
                            CATALOG MANAGEMENT
                        </p>
                        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                            Sizes & Colors
                        </h1>
                        <p className="mt-2 max-w-xl text-sm leading-6 text-[#777B70]">
                            Manage reusable product options for your PATO catalog.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={isSizeTab ? openCreateSize : openCreateColor}
                        className="rounded-lg bg-[#20251D] px-5 py-3 text-sm font-medium text-[#EAE7DC] transition hover:bg-[#343D2E]"
                    >
                        + Add {isSizeTab ? "size" : "color"}
                    </button>
                </div>

                <div className="mb-6 flex w-fit rounded-xl border border-[#E7E5DC] bg-white p-1">
                    <button
                        type="button"
                        onClick={() => {
                            setActiveTab("sizes");
                            setSearch("");
                            setStatusFilter("all");
                            setTypeFilter("all");
                            setError("");
                        }}
                        className={`rounded-lg px-5 py-2.5 text-sm font-medium transition ${isSizeTab ? "bg-[#20251D] text-[#EAE7DC]" : "text-[#777B70] hover:bg-[#F6F5F0]"}`}
                    >
                        Sizes <span className="ml-1 opacity-70">({sizes.length})</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setActiveTab("colors");
                            setSearch("");
                            setStatusFilter("all");
                            setTypeFilter("all");
                            setError("");
                        }}
                        className={`rounded-lg px-5 py-2.5 text-sm font-medium transition ${!isSizeTab ? "bg-[#20251D] text-[#EAE7DC]" : "text-[#777B70] hover:bg-[#F6F5F0]"}`}
                    >
                        Colors <span className="ml-1 opacity-70">({colors.length})</span>
                    </button>
                </div>

                {notice && (
                    <div className="mb-5 rounded-lg border border-[#D6E2CE] bg-[#EDF3E8] px-4 py-3 text-sm text-[#405638]">
                        {notice}
                    </div>
                )}

                {error && !modalOpen && (
                    <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <section className="overflow-hidden rounded-xl border border-[#E7E5DC] bg-white">
                    <div className="flex flex-col gap-3 border-b border-[#EEECE5] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                        <div>
                            <h2 className="text-sm font-semibold">
                                {isSizeTab ? "Available sizes" : "Available colors"}
                            </h2>
                            <p className="mt-1 text-xs text-[#858A7D]">
                                {isSizeTab
                                    ? `${filteredSizes.length} of ${sizes.length} sizes`
                                    : `${filteredColors.length} of ${colors.length} colors`}
                            </p>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder={isSizeTab ? "Search sizes..." : "Search colors..."}
                                className={`${inputClass} sm:w-56`}
                            />

                            {isSizeTab && (
                                <select
                                    value={typeFilter}
                                    onChange={(event) => setTypeFilter(event.target.value)}
                                    className={`${inputClass} sm:w-36`}
                                >
                                    <option value="all">All types</option>
                                    <option value="LETTER">Letter</option>
                                    <option value="NUMERIC">Numeric</option>
                                    <option value="ONE_SIZE">One size</option>
                                    <option value="OTHER">Other</option>
                                </select>
                            )}

                            <select
                                value={statusFilter}
                                onChange={(event) => setStatusFilter(event.target.value)}
                                className={`${inputClass} sm:w-36`}
                            >
                                <option value="all">All statuses</option>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>
                    </div>

                    {loading ? (
                        <div className="p-12 text-center text-sm text-[#858A7D]">
                            Loading catalog...
                        </div>
                    ) : isSizeTab ? (
                        filteredSizes.length === 0 ? (
                            <div className="p-12 text-center">
                                <p className="text-sm font-medium">No sizes found</p>
                                <p className="mt-1 text-xs text-[#858A7D]">
                                    Create a size option or change your filters.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-170 text-left">
                                    <thead className="bg-[#FAF9F6] text-[10px] uppercase tracking-[0.13em] text-[#858A7D]">
                                        <tr>
                                            <th className="px-5 py-4 font-medium">Size</th>
                                            <th className="px-5 py-4 font-medium">Code</th>
                                            <th className="px-5 py-4 font-medium">Type</th>
                                            <th className="px-5 py-4 font-medium">Used by variants</th>
                                            <th className="px-5 py-4 font-medium">Status</th>
                                            <th className="px-5 py-4 text-right font-medium">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#F0EFEA]">
                                        {filteredSizes.map((size) => (
                                            <tr key={size.id} className="transition hover:bg-[#FCFBF8]">
                                                <td className="px-5 py-4">
                                                    <p className="font-medium">{size.name}</p>
                                                    <p className="mt-0.5 text-xs text-[#96988F]">
                                                        Display order: {size.sortOrder}
                                                    </p>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <span className="rounded-md bg-[#F3F2ED] px-2.5 py-1 font-mono text-xs">
                                                        {size.code}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4 text-sm text-[#777B70]">
                                                    {sizeTypeLabels[size.type]}
                                                </td>
                                                <td className="px-5 py-4 text-sm tabular-nums">
                                                    {size._count?.variants ?? 0}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${size.isActive ? "bg-[#EDF3E8] text-[#60be21] border border-[#60be21]" : "bg-[#F1F0ED] text-[#f30e0e] border border-[#f30e0e]"}`}>
                                                        {size.isActive ? "Active" : "Inactive"}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center justify-end gap-3 text-xs font-medium">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditSize(size)}
                                                            className="text-[#52613E] hover:underline"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => void toggleSizeStatus(size)}
                                                            className="text-[#858A7D] hover:text-[#20251D]"
                                                        >
                                                            {size.isActive ? "Deactivate" : "Activate"}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )
                    ) : filteredColors.length === 0 ? (
                        <div className="p-12 text-center">
                            <p className="text-sm font-medium">No colors found</p>
                            <p className="mt-1 text-xs text-[#858A7D]">
                                Create a color option or change your filters.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-170 text-left">
                                <thead className="bg-[#FAF9F6] text-[10px] uppercase tracking-[0.13em] text-[#858A7D]">
                                    <tr>
                                        <th className="px-5 py-4 font-medium">Color</th>
                                        <th className="px-5 py-4 font-medium">Slug</th>
                                        <th className="px-5 py-4 font-medium">Hex code</th>
                                        <th className="px-5 py-4 font-medium">Used by variants</th>
                                        <th className="px-5 py-4 font-medium">Status</th>
                                        <th className="px-5 py-4 text-right font-medium">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#F0EFEA]">
                                    {filteredColors.map((color) => (
                                        <tr key={color.id} className="transition hover:bg-[#FCFBF8]">
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <span
                                                        className="h-9 w-9 rounded-full border border-black/10"
                                                        style={{ backgroundColor: color.hexCode ?? "#E8E6DE" }}
                                                    />
                                                    <span className="font-medium">{color.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-5 py-4 text-sm text-[#777B70]">
                                                {color.slug}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span className="font-mono text-xs text-[#777B70]">
                                                    {color.hexCode ?? "—"}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4 text-sm tabular-nums">
                                                {color._count?.variants ?? 0}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${color.isActive ? "bg-[#EDF3E8] text-[#506443]" : "bg-[#F1F0ED] text-[#858A7D]"}`}>
                                                    {color.isActive ? "Active" : "Inactive"}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex items-center justify-end gap-3 text-xs font-medium">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditColor(color)}
                                                        className="text-[#52613E] hover:underline"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => void toggleColorStatus(color)}
                                                        className="text-[#858A7D] hover:text-[#20251D]"
                                                    >
                                                        {color.isActive ? "Deactivate" : "Activate"}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <p className="mt-4 text-xs leading-5 text-[#858A7D]">
                    Options already used by product variants are protected by the server.
                    You can still update their display names and active status where permitted.
                </p>
            </div>

            {modalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#141810]/55 p-4 backdrop-blur-[2px]"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget && !saving) {
                            setModalOpen(false);
                        }
                    }}
                >
                    <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-start justify-between border-b border-[#EEECE5] px-6 py-5">
                            <div>
                                <p className="text-[10px] font-semibold tracking-[0.18em] text-[#858A7D]">
                                    PRODUCT CATALOG
                                </p>
                                <h2 className="mt-1 text-xl font-semibold">
                                    {isSizeTab
                                        ? editingSize ? "Edit size" : "Create size"
                                        : editingColor ? "Edit color" : "Create color"}
                                </h2>
                            </div>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => setModalOpen(false)}
                                className="rounded-md px-2 py-1 text-xl text-[#858A7D] hover:bg-[#F3F2ED]"
                                aria-label="Close"
                            >
                                ×
                            </button>
                        </div>

                        {isSizeTab ? (
                            <form onSubmit={saveSize} className="space-y-5 p-6">
                                {error && (
                                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                        {error}
                                    </div>
                                )}

                                <Field label="Size name">
                                    <input
                                        required
                                        minLength={1}
                                        maxLength={50}
                                        value={sizeForm.name}
                                        onChange={(event) => {
                                            const name = event.target.value;
                                            setSizeForm((current) => ({
                                                ...current,
                                                name,
                                                ...(editingSize ? {} : {
                                                    code: name.trim().toUpperCase().replace(/\s+/g, "-"),
                                                }),
                                            }));
                                        }}
                                        placeholder="e.g. Extra Large"
                                        className={inputClass}
                                    />
                                </Field>

                                <div className="grid gap-5 sm:grid-cols-2">
                                    <Field label="Size code">
                                        <input
                                            required
                                            maxLength={20}
                                            pattern="[a-zA-Z0-9_-]+"
                                            value={sizeForm.code}
                                            onChange={(event) =>
                                                setSizeForm((current) => ({
                                                    ...current,
                                                    code: event.target.value.toUpperCase(),
                                                }))
                                            }
                                            placeholder="XL"
                                            className={inputClass}
                                        />
                                    </Field>

                                    <Field label="Size type">
                                        <select
                                            value={sizeForm.type}
                                            onChange={(event) =>
                                                setSizeForm((current) => ({
                                                    ...current,
                                                    type: event.target.value as SizeType,
                                                }))
                                            }
                                            className={inputClass}
                                        >
                                            <option value="LETTER">Letter (S, M, L, XL)</option>
                                            <option value="NUMERIC">Numeric (28, 30, 32)</option>
                                            <option value="ONE_SIZE">One size</option>
                                            <option value="OTHER">Other</option>
                                        </select>
                                    </Field>
                                </div>

                                <Field label="Display order">
                                    <input
                                        type="number"
                                        min="0"
                                        max="10000"
                                        required
                                        value={sizeForm.sortOrder}
                                        onChange={(event) =>
                                            setSizeForm((current) => ({
                                                ...current,
                                                sortOrder: event.target.value,
                                            }))
                                        }
                                        className={inputClass}
                                    />
                                </Field>

                                {editingSize && (editingSize._count?.variants ?? 0) > 0 && (
                                    <div className="rounded-lg border border-[#E8E4D5] bg-[#FAF8F0] px-4 py-3 text-xs leading-5 text-[#77704E]">
                                        This size is used by {editingSize._count?.variants} product variant(s).
                                        Its code and type are locked to protect existing products.
                                    </div>
                                )}

                                <label className="flex items-center gap-3 rounded-lg bg-[#F8F7F3] px-4 py-3">
                                    <input
                                        type="checkbox"
                                        checked={sizeForm.isActive}
                                        onChange={(event) =>
                                            setSizeForm((current) => ({
                                                ...current,
                                                isActive: event.target.checked,
                                            }))
                                        }
                                        className="h-4 w-4 accent-[#52613E]"
                                    />
                                    <span>
                                        <span className="block text-sm font-medium">Active size</span>
                                        <span className="mt-0.5 block text-xs text-[#858A7D]">
                                            Available for new product variants.
                                        </span>
                                    </span>
                                </label>

                                <div className="flex flex-col-reverse gap-2 border-t border-[#EEECE5] pt-5 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => setModalOpen(false)}
                                        className="rounded-lg border border-[#E4E1D7] px-5 py-3 text-sm font-medium text-[#62665B] hover:bg-[#F8F7F3]"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="rounded-lg bg-[#20251D] px-6 py-3 text-sm font-medium text-[#EAE7DC] hover:bg-[#343D2E] disabled:opacity-60"
                                    >
                                        {saving ? "Saving..." : editingSize ? "Save changes" : "Create size"}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <form onSubmit={saveColor} className="space-y-5 p-6">
                                {error && (
                                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                        {error}
                                    </div>
                                )}

                                <Field label="Color name">
                                    <input
                                        required
                                        minLength={1}
                                        maxLength={50}
                                        value={colorForm.name}
                                        onChange={(event) => {
                                            const name = event.target.value;
                                            setColorForm((current) => ({
                                                ...current,
                                                name,
                                                ...(editingColor ? {} : { slug: slugify(name) }),
                                            }));
                                        }}
                                        placeholder="e.g. Olive Green"
                                        className={inputClass}
                                    />
                                </Field>

                                <Field label="URL slug">
                                    <input
                                        required
                                        minLength={1}
                                        maxLength={60}
                                        pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                                        value={colorForm.slug}
                                        onChange={(event) =>
                                            setColorForm((current) => ({
                                                ...current,
                                                slug: event.target.value,
                                            }))
                                        }
                                        placeholder="olive-green"
                                        className={inputClass}
                                    />
                                </Field>

                                <Field label="Hex color">
                                    <div className="flex gap-3">
                                        <input
                                            type="color"
                                            value={/^#[0-9a-fA-F]{6}$/.test(colorForm.hexCode) ? colorForm.hexCode : "#68734B"}
                                            onChange={(event) =>
                                                setColorForm((current) => ({
                                                    ...current,
                                                    hexCode: event.target.value.toUpperCase(),
                                                }))
                                            }
                                            className="h-12 w-14 cursor-pointer rounded-lg border border-[#E4E1D7] bg-white p-1"
                                        />
                                        <input
                                            value={colorForm.hexCode}
                                            onChange={(event) =>
                                                setColorForm((current) => ({
                                                    ...current,
                                                    hexCode: event.target.value.toUpperCase(),
                                                }))
                                            }
                                            maxLength={7}
                                            placeholder="#68734B"
                                            className={inputClass}
                                        />
                                    </div>
                                    <span className="mt-2 block text-xs text-[#96988F]">
                                        Optional. Use a six-digit hex value, for example #68734B.
                                    </span>
                                </Field>

                                {editingColor && (editingColor._count?.variants ?? 0) > 0 && (
                                    <div className="rounded-lg border border-[#E8E4D5] bg-[#FAF8F0] px-4 py-3 text-xs leading-5 text-[#77704E]">
                                        This color is used by {editingColor._count?.variants} product variant(s).
                                        Its slug and hex code are locked to protect existing products.
                                    </div>
                                )}

                                <label className="flex items-center gap-3 rounded-lg bg-[#F8F7F3] px-4 py-3">
                                    <input
                                        type="checkbox"
                                        checked={colorForm.isActive}
                                        onChange={(event) =>
                                            setColorForm((current) => ({
                                                ...current,
                                                isActive: event.target.checked,
                                            }))
                                        }
                                        className="h-4 w-4 accent-[#52613E]"
                                    />
                                    <span>
                                        <span className="block text-sm font-medium">Active color</span>
                                        <span className="mt-0.5 block text-xs text-[#858A7D]">
                                            Available for new product variants.
                                        </span>
                                    </span>
                                </label>

                                <div className="flex flex-col-reverse gap-2 border-t border-[#EEECE5] pt-5 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => setModalOpen(false)}
                                        className="rounded-lg border border-[#E4E1D7] px-5 py-3 text-sm font-medium text-[#62665B] hover:bg-[#F8F7F3]"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="rounded-lg bg-[#20251D] px-6 py-3 text-sm font-medium text-[#EAE7DC] hover:bg-[#343D2E] disabled:opacity-60"
                                    >
                                        {saving ? "Saving..." : editingColor ? "Save changes" : "Create color"}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </main>
    );
}