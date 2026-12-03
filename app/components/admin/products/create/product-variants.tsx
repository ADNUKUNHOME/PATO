
"use client";

import { useEffect, useState } from "react";
import {
    useFieldArray,
    useFormContext,
} from "react-hook-form";
import { z } from "zod";
import {
    AlertCircle,
    Check,
    LoaderCircle,
    Plus,
    RefreshCw,
    Trash2,
} from "lucide-react";

import { createProductSchema } from "@/lib/validations/product";

type ProductFormInput = z.input<typeof createProductSchema>;

type Option = {
    id: string;
    name: string;
};

type OptionsResponse = {
    sizes?: Option[];
    colors?: Option[];
};

function createSku(
    slug: string,
    size: string,
    color: string,
) {
    const parts = [slug, size, color]
        .map((part) =>
            part
                .trim()
                .toUpperCase()
                .replace(/[^A-Z0-9]+/g, "-")
                .replace(/^-|-$/g, ""),
        )
        .filter(Boolean);

    return parts.join("-").slice(0, 100);
}

export function ProductVariants() {
    const {
        control,
        register,
        watch,
        formState: { errors },
    } = useFormContext<ProductFormInput>();

    const { fields, replace, remove } = useFieldArray({
        control,
        name: "variants",
    });

    const [sizes, setSizes] = useState<Option[]>([]);
    const [colors, setColors] = useState<Option[]>([]);
    const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
    const [selectedColors, setSelectedColors] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const productSlug = watch("slug") || "PATO";
    const variantCount = fields.length;

    useEffect(() => {
        const controller = new AbortController();

        async function loadOptions() {
            try {
                setLoading(true);
                setLoadError("");

                const [sizesResponse, colorsResponse] = await Promise.all([
                    fetch("/api/admin/sizes?isActive=true", {
                        cache: "no-store",
                        signal: controller.signal,
                    }),
                    fetch("/api/admin/colors?isActive=true", {
                        cache: "no-store",
                        signal: controller.signal,
                    }),
                ]);

                if (!sizesResponse.ok || !colorsResponse.ok) {
                    throw new Error("Unable to load sizes and colours.");
                }

                const [sizesData, colorsData] = (await Promise.all([
                    sizesResponse.json(),
                    colorsResponse.json(),
                ])) as [OptionsResponse, OptionsResponse];

                setSizes(sizesData.sizes ?? []);
                setColors(colorsData.colors ?? []);
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") {
                    return;
                }

                setLoadError(
                    error instanceof Error
                        ? error.message
                        : "Something went wrong while loading options.",
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadOptions();

        return () => controller.abort();
    }, []);

    function toggleSelection(
        id: string,
        selected: string[],
        setter: (value: string[]) => void,
    ) {
        setter(
            selected.includes(id)
                ? selected.filter((item) => item !== id)
                : [...selected, id],
        );
    }

    function generateVariants() {
        if (!selectedSizes.length || !selectedColors.length) return;

        const generated = selectedSizes.flatMap((sizeId) => {
            const size = sizes.find((item) => item.id === sizeId);
            if (!size) return [];

            return selectedColors.flatMap((colorId) => {
                const color = colors.find((item) => item.id === colorId);
                if (!color) return [];

                return [{
                    sku: createSku(productSlug, size.name, color.name),
                    sizeId,
                    colorId,
                    price: 0,
                    compareAtPrice: null,
                    costPrice: null,
                    initialStock: 0,
                    lowStockThreshold: 3,
                    isActive: true,
                    sortOrder: 0,
                }];
            });
        });

        replace(
            generated.map((variant, index) => ({
                ...variant,
                sortOrder: index,
            })),
        );
    }

    function clearVariants() {
        replace([]);
    }

    if (loading) {
        return (
            <section className="rounded-2xl border border-border bg-card p-6">
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <LoaderCircle className="size-4 animate-spin" />
                    Loading available sizes and colours...
                </div>
            </section>
        );
    }

    if (loadError) {
        return (
            <section className="rounded-2xl border border-border bg-card p-6">
                <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 size-5 text-destructive" />
                    <div className="flex-1">
                        <p className="font-medium">Could not load variant options</p>
                        <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="mt-4 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4"
                        >
                            <RefreshCw className="size-4" />
                            Reload page
                        </button>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className="space-y-6 rounded-2xl border border-border bg-card p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        Product configuration
                    </p>
                    <h2 className="mt-2 text-xl font-semibold tracking-tight">
                        Variants & inventory
                    </h2>
                    <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
                        Select the available sizes and colours. We will generate
                        a separate inventory record for every combination.
                    </p>
                </div>

                <div className="rounded-xl border border-border px-4 py-3">
                    <p className="text-xs text-muted-foreground">Total variants</p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums">
                        {variantCount}
                    </p>
                </div>
            </div>

            {variantCount === 0 ? (
                <>
                    <div className="space-y-3">
                        <div>
                            <h3 className="text-sm font-semibold">1. Choose sizes</h3>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Select every size you plan to sell.
                            </p>
                        </div>

                        {sizes.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                                No active sizes found. Add sizes from the admin size
                                management section first.
                            </p>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                {sizes.map((size) => {
                                    const active = selectedSizes.includes(size.id);

                                    return (
                                        <button
                                            key={size.id}
                                            type="button"
                                            onClick={() =>
                                                toggleSelection(size.id, selectedSizes, setSelectedSizes)
                                            }
                                            className={`inline-flex min-w-12 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition ${active
                                                ? "border-[#354334] bg-[#354334] text-[#F2EFE5]"
                                                : "border-border bg-background hover:border-foreground/40"
                                                }`}
                                        >
                                            {active && <Check className="size-3.5" />}
                                            {size.name}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="space-y-3">
                        <div>
                            <h3 className="text-sm font-semibold">2. Choose colours</h3>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Select the colours available for this product.
                            </p>
                        </div>

                        {colors.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                                No active colours found. Add colours from the admin
                                colour management section first.
                            </p>
                        ) : (
                            <div className="flex flex-wrap gap-2">
                                {colors.map((color) => {
                                    const active = selectedColors.includes(color.id);

                                    return (
                                        <button
                                            key={color.id}
                                            type="button"
                                            onClick={() =>
                                                toggleSelection(
                                                    color.id,
                                                    selectedColors,
                                                    setSelectedColors,
                                                )
                                            }
                                            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition ${active
                                                ? "border-[#354334] bg-[#354334] text-[#F2EFE5]"
                                                : "border-border bg-background hover:border-foreground/40"
                                                }`}
                                        >
                                            {active && <Check className="size-3.5" />}
                                            {color.name}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-muted-foreground">
                            {selectedSizes.length} sizes × {selectedColors.length} colours
                            {" "} = {selectedSizes.length * selectedColors.length} combinations
                        </p>

                        <button
                            type="button"
                            onClick={generateVariants}
                            disabled={!selectedSizes.length || !selectedColors.length}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#354334] px-5 py-3 text-sm font-medium text-[#F2EFE5] transition hover:bg-[#293528] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <Plus className="size-4" />
                            Generate variants
                        </button>
                    </div>
                </>
            ) : (
                <>
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                            <h3 className="font-semibold">Variant details</h3>
                            <p className="mt-1 text-sm text-muted-foreground">
                                Set the SKU, pricing and stock for each combination.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={clearVariants}
                            className="inline-flex items-center gap-2 self-start text-sm text-destructive hover:underline"
                        >
                            <Trash2 className="size-4" />
                            Clear variants
                        </button>
                    </div>

                    <div className="space-y-4">
                        {fields.map((field, index) => {
                            const size = sizes.find((item) => item.id === field.sizeId);
                            const color = colors.find((item) => item.id === field.colorId);
                            const variantError = errors.variants?.[index];

                            return (
                                <div
                                    key={field.id}
                                    className="space-y-4 rounded-xl border border-border p-4 sm:p-5"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <p className="font-semibold">
                                                {size?.name ?? "Size"} / {color?.name ?? "Colour"}
                                            </p>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                Variant {String(index + 1).padStart(2, "0")}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => remove(index)}
                                            aria-label={`Remove ${size?.name ?? ""} ${color?.name ?? ""} variant`}
                                            className="rounded-lg p-2 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                                        >
                                            <Trash2 className="size-4" />
                                        </button>
                                    </div>

                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="space-y-1.5 sm:col-span-2">
                                            <label className="text-xs font-medium">SKU</label>
                                            <input
                                                {...register(`variants.${index}.sku`)}
                                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm uppercase outline-none focus:border-foreground"
                                                placeholder="PATO-TSHIRT-M-BLACK"
                                            />
                                            {variantError?.sku?.message && (
                                                <p className="text-xs text-destructive">
                                                    {variantError.sku.message}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium">
                                                Selling price (₹) *
                                            </label>
                                            <input
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                {...register(`variants.${index}.price`, {
                                                    valueAsNumber: true,
                                                })}
                                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-foreground"
                                                placeholder="999.00"
                                            />
                                            {variantError?.price?.message && (
                                                <p className="text-xs text-destructive">
                                                    {variantError.price.message}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium">
                                                Compare-at price (₹)
                                            </label>
                                            <input
                                                type="number"
                                                min="0.01"
                                                step="0.01"
                                                {...register(`variants.${index}.compareAtPrice`, {
                                                    setValueAs: (value) =>
                                                        value === "" ? null : Number(value),
                                                })}
                                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-foreground"
                                                placeholder="Optional"
                                            />
                                            {variantError?.compareAtPrice?.message && (
                                                <p className="text-xs text-destructive">
                                                    {variantError.compareAtPrice.message}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium">
                                                Cost price (₹)
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                {...register(`variants.${index}.costPrice`, {
                                                    setValueAs: (value) =>
                                                        value === "" ? null : Number(value),
                                                })}
                                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-foreground"
                                                placeholder="Optional"
                                            />
                                            {variantError?.costPrice?.message && (
                                                <p className="text-xs text-destructive">
                                                    {variantError.costPrice.message}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium">
                                                Initial stock *
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                {...register(`variants.${index}.initialStock`, {
                                                    valueAsNumber: true,
                                                })}
                                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-foreground"
                                            />
                                            {variantError?.initialStock?.message && (
                                                <p className="text-xs text-destructive">
                                                    {variantError.initialStock.message}
                                                </p>
                                            )}
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium">
                                                Low-stock threshold
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="1"
                                                {...register(`variants.${index}.lowStockThreshold`, {
                                                    valueAsNumber: true,
                                                })}
                                                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-foreground"
                                            />
                                            {variantError?.lowStockThreshold?.message && (
                                                <p className="text-xs text-destructive">
                                                    {variantError.lowStockThreshold.message}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="rounded-xl bg-muted/50 p-4">
                        <p className="text-sm font-medium">Inventory reminder</p>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                            Initial stock is recorded separately for each variant.
                            Products with zero stock can still be created, but their
                            inventory will start at zero.
                        </p>
                    </div>
                </>
            )}
        </section>
    );
}
