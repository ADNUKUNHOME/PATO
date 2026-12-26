"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Category = {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string | null;
    isActive: boolean;
    sortOrder: number;
    parentId: string | null;
    createdAt: string;
    updatedAt: string;
    _count?: {
        children: number;
        products: number;
    };
};

type CategoryForm = {
    name: string;
    slug: string;
    description: string;
    imageUrl: string;
    parentId: string;
    sortOrder: string;
    isActive: boolean;
};

const emptyForm: CategoryForm = {
    name: "",
    slug: "",
    description: "",
    imageUrl: "",
    parentId: "",
    sortOrder: "0",
    isActive: true,
};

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

const inputClass =
    "w-full rounded-lg border border-[#E4E1D7] bg-white px-3.5 py-3 text-sm text-[#20251D] outline-none transition placeholder:text-[#A5A69D] focus:border-[#68734B] focus:ring-2 focus:ring-[#68734B]/10";

export default function CategoriesPage() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [modalOpen, setModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [form, setForm] = useState<CategoryForm>(emptyForm);

    const loadCategories = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const data = await readResponse(
                await fetch("/api/admin/categories", {
                    cache: "no-store",
                }),
            );

            setCategories(data.categories ?? []);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load categories.",
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadCategories();
    }, [loadCategories]);

    const filteredCategories = useMemo(() => {
        const query = search.trim().toLowerCase();

        return categories.filter((category) => {
            const matchesSearch =
                !query ||
                category.name.toLowerCase().includes(query) ||
                category.slug.toLowerCase().includes(query);

            const matchesStatus =
                statusFilter === "all" ||
                (statusFilter === "active" && category.isActive) ||
                (statusFilter === "inactive" && !category.isActive);

            return matchesSearch && matchesStatus;
        });
    }, [categories, search, statusFilter]);

    const parentName = (parentId: string | null) =>
        categories.find((category) => category.id === parentId)?.name ?? "—";

    function openCreate() {
        setEditingCategory(null);
        setForm(emptyForm);
        setError("");
        setNotice("");
        setModalOpen(true);
    }

    function openEdit(category: Category) {
        setEditingCategory(category);
        setForm({
            name: category.name,
            slug: category.slug,
            description: category.description ?? "",
            imageUrl: category.imageUrl ?? "",
            parentId: category.parentId ?? "",
            sortOrder: String(category.sortOrder),
            isActive: category.isActive,
        });
        setError("");
        setNotice("");
        setModalOpen(true);
    }

    function updateField<K extends keyof CategoryForm>(
        key: K,
        value: CategoryForm[K],
    ) {
        setForm((current) => ({ ...current, [key]: value }));
    }

    async function handleSave(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSaving(true);
        setError("");
        setNotice("");

        const payload = {
            name: form.name.trim(),
            slug: form.slug.trim(),
            description: form.description.trim() || (editingCategory ? null : undefined),
            imageUrl: form.imageUrl.trim() || (editingCategory ? null : undefined),
            parentId: form.parentId || null,
            sortOrder: Number(form.sortOrder),
            isActive: form.isActive,
        };

        try {
            const response = await fetch(
                editingCategory
                    ? `/api/admin/categories/${editingCategory.id}`
                    : "/api/admin/categories",
                {
                    method: editingCategory ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                },
            );

            await readResponse(response);
            setModalOpen(false);
            setNotice(
                editingCategory
                    ? "Category updated successfully."
                    : "Category created successfully.",
            );
            await loadCategories();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to save category.",
            );
        } finally {
            setSaving(false);
        }
    }

    async function toggleStatus(category: Category) {
        setError("");
        setNotice("");

        try {
            const response = await fetch(
                `/api/admin/categories/${category.id}`,
                {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ isActive: !category.isActive }),
                },
            );

            await readResponse(response);
            setNotice(
                `${category.name} is now ${category.isActive ? "inactive" : "active"}.`,
            );
            await loadCategories();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to update category status.",
            );
        }
    }

    return (
        <main className="min-h-screen bg-[#F6F5F0] p-4 text-[#20251D] sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl">
                <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div>
                        <p className="mb-2 text-[10px] font-semibold tracking-[0.2em] text-[#858A7D]">
                            CATALOG MANAGEMENT
                        </p>
                        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                            Categories
                        </h1>
                        <p className="mt-2 max-w-xl text-sm leading-6 text-[#777B70]">
                            Organize your products into categories and subcategories.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreate}
                        className="rounded-lg bg-[#20251D] px-5 py-3 text-sm font-medium text-[#EAE7DC] transition hover:bg-[#343D2E]"
                    >
                        + Add category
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
                            <h2 className="text-sm font-semibold">All categories</h2>
                            <p className="mt-1 text-xs text-[#858A7D]">
                                {filteredCategories.length} of {categories.length} categories
                            </p>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search categories..."
                                className={`${inputClass} sm:w-60`}
                            />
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
                            Loading categories...
                        </div>
                    ) : filteredCategories.length === 0 ? (
                        <div className="p-12 text-center">
                            <p className="text-sm font-medium">No categories found</p>
                            <p className="mt-1 text-xs text-[#858A7D]">
                                Try changing your search or create a category.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-190 text-left">
                                <thead className="bg-[#FAF9F6] text-[10px] uppercase tracking-[0.13em] text-[#858A7D]">
                                    <tr>
                                        <th className="px-5 py-4 font-medium">Category</th>
                                        <th className="px-5 py-4 font-medium">Parent</th>
                                        <th className="px-5 py-4 font-medium">Products</th>
                                        <th className="px-5 py-4 font-medium">Subcategories</th>
                                        <th className="px-5 py-4 font-medium">Status</th>
                                        <th className="px-5 py-4 text-right font-medium">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#F0EFEA]">
                                    {filteredCategories.map((category) => (
                                        <tr key={category.id} className="transition hover:bg-[#FCFBF8]">
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F1F0E9] text-xs font-semibold text-[#68734B]">
                                                        {category.imageUrl ? (
                                                            // eslint-disable-next-line @next/next/no-img-element
                                                            <img
                                                                src={category.imageUrl}
                                                                alt=""
                                                                className="h-full w-full object-cover"
                                                            />
                                                        ) : (
                                                            category.name.slice(0, 2).toUpperCase()
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-medium">{category.name}</p>
                                                        <p className="mt-0.5 text-xs text-[#96988F]">
                                                            /{category.slug}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-5 py-4 text-sm text-[#777B70]">
                                                {parentName(category.parentId)}
                                            </td>
                                            <td className="px-5 py-4 text-sm tabular-nums">
                                                {category._count?.products ?? 0}
                                            </td>
                                            <td className="px-5 py-4 text-sm tabular-nums">
                                                {category._count?.children ?? 0}
                                            </td>
                                            <td className="px-5 py-4">
                                                <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium ${category.isActive ? "bg-[#EDF3E8] text-[#60be21] border border-[#60be21]" : "bg-[#F1F0ED] text-[#f30e0e] border border-[#f30e0e]"}`}>
                                                    {category.isActive ? "Active" : "Inactive"}
                                                </span>
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="flex items-center justify-end gap-3 text-xs font-medium">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEdit(category)}
                                                        className="text-[#52613E] hover:underline"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => void toggleStatus(category)}
                                                        className="text-[#858A7D] hover:text-[#20251D]"
                                                    >
                                                        {category.isActive ? "Deactivate" : "Activate"}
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
                    <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-start justify-between border-b border-[#EEECE5] px-6 py-5">
                            <div>
                                <p className="text-[10px] font-semibold tracking-[0.18em] text-[#858A7D]">
                                    CATALOG
                                </p>
                                <h2 className="mt-1 text-xl font-semibold">
                                    {editingCategory ? "Edit category" : "Create category"}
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

                        <form onSubmit={handleSave} className="space-y-5 p-6">
                            {error && (
                                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                    {error}
                                </div>
                            )}

                            <div className="grid gap-5 sm:grid-cols-2">
                                <Field label="Category name">
                                    <input
                                        required
                                        minLength={2}
                                        maxLength={100}
                                        value={form.name}
                                        onChange={(event) => {
                                            const name = event.target.value;
                                            setForm((current) => ({
                                                ...current,
                                                name,
                                                ...(editingCategory ? {} : { slug: slugify(name) }),
                                            }));
                                        }}
                                        placeholder="e.g. Men's Clothing"
                                        className={inputClass}
                                    />
                                </Field>

                                <Field label="URL slug">
                                    <input
                                        required
                                        minLength={2}
                                        maxLength={120}
                                        pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                                        value={form.slug}
                                        onChange={(event) => updateField("slug", event.target.value)}
                                        placeholder="mens-clothing"
                                        className={inputClass}
                                    />
                                </Field>

                                <Field label="Parent category">
                                    <select
                                        value={form.parentId}
                                        onChange={(event) => updateField("parentId", event.target.value)}
                                        className={inputClass}
                                    >
                                        <option value="">None — top-level category</option>
                                        {categories
                                            .filter((category) =>
                                                category.isActive &&
                                                category.id !== editingCategory?.id
                                            )
                                            .map((category) => (
                                                <option key={category.id} value={category.id}>
                                                    {category.name}
                                                </option>
                                            ))}
                                    </select>
                                </Field>

                                <Field label="Display order">
                                    <input
                                        type="number"
                                        min="0"
                                        max="10000"
                                        required
                                        value={form.sortOrder}
                                        onChange={(event) => updateField("sortOrder", event.target.value)}
                                        className={inputClass}
                                    />
                                </Field>
                            </div>

                            <Field label="Image URL (optional)">
                                <input
                                    type="url"
                                    value={form.imageUrl}
                                    onChange={(event) => updateField("imageUrl", event.target.value)}
                                    placeholder="https://..."
                                    className={inputClass}
                                />
                            </Field>

                            <Field label="Description (optional)">
                                <textarea
                                    rows={3}
                                    maxLength={1000}
                                    value={form.description}
                                    onChange={(event) => updateField("description", event.target.value)}
                                    placeholder="A short description of this category..."
                                    className={`${inputClass} resize-y`}
                                />
                            </Field>

                            <label className="flex items-center gap-3 rounded-lg bg-[#F8F7F3] px-4 py-3">
                                <input
                                    type="checkbox"
                                    checked={form.isActive}
                                    onChange={(event) => updateField("isActive", event.target.checked)}
                                    className="h-4 w-4 accent-[#52613E]"
                                />
                                <span>
                                    <span className="block text-sm font-medium">Active category</span>
                                    <span className="mt-0.5 block text-xs text-[#858A7D]">
                                        Active categories can be used in the storefront.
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
                                    className="rounded-lg bg-[#20251D] px-6 py-3 text-sm font-medium text-[#EAE7DC] hover:bg-[#343D2E] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {saving ? "Saving..." : editingCategory ? "Save changes" : "Create category"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </main>
    );
}