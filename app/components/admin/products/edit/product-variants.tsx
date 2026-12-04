
"use client";

import { useEffect, useState } from "react";
import {
    useFieldArray,
    useFormContext,
} from "react-hook-form";
import { z } from "zod";
import {
    AlertCircle,
    LoaderCircle,
    Plus,
    RefreshCw,
    ToggleLeft,
    ToggleRight,
} from "lucide-react";

import { updateProductSchema } from "@/lib/validations/product";

type ProductFormInput = z.input<typeof updateProductSchema>;

type Option = {
    id: string;
    name: string;
};

type OptionsResponse = {
    sizes?: Option[];
    colors?: Option[];
};

type ProductVariantStock = {
    id: string;
    quantity: number;
};

type ProductVariantsProps = {
    stockByVariantId: Record<string, number>;
};

function createSku(slug: string, size: string, color: string) {
    return [slug, size, color]
        .map((part) =>
            part
                .trim()
                .toUpperCase()
                .replace(/[^A-Z0-9]+/g, "-")
                .replace(/^-|-$/g, ""),
        )
        .filter(Boolean)
        .join("-")
        .slice(0, 100);
}

const inputClassName =
    "w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none transition focus:border-[#454C32]";

export function ProductVariants({
    stockByVariantId,
}: ProductVariantsProps) {
    const {
        control,
        register,
        watch,
        setValue,
        getValues,
        formState: { errors },
    } = useFormContext<ProductFormInput>();


    const { fields, append } = useFieldArray({
        control,
        name: "variants",
        keyName: "fieldKey",
    });

    const [sizes, setSizes] = useState<Option[]>([]);
    const [colors, setColors] = useState<Option[]>([]);
    const [selectedSize, setSelectedSize] = useState("");
    const [selectedColor, setSelectedColor] = useState("");
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const productSlug = watch("slug") || "PATO";
    const currentVariants = watch("variants") ?? [];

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

                const [sizesData, colorsData] = await Promise.all([
                    sizesResponse.json(),
                    colorsResponse.json(),
                ]) as [OptionsResponse, OptionsResponse];

                if (!sizesResponse.ok || !colorsResponse.ok) {
                    throw new Error("Unable to load available sizes and colours.");
                }

                setSizes(sizesData.sizes ?? []);
                setColors(colorsData.colors ?? []);
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") {
                    return;
                }

                setLoadError(
                    error instanceof Error
                        ? error.message
                        : "Unable to load variant options.",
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

    function addVariant() {
        if (!selectedSize || !selectedColor) return;

        const combinationExists = currentVariants.some(
            (variant) =>
                variant.sizeId === selectedSize &&
                variant.colorId === selectedColor,
        );

        if (combinationExists) return;

        const size = sizes.find((item) => item.id === selectedSize);
        const color = colors.find((item) => item.id === selectedColor);

        if (!size || !color) return;

        append({
            sku: createSku(productSlug, size.name, color.name),
            sizeId: selectedSize,
            colorId: selectedColor,
            price: 0.01,
            compareAtPrice: null,
            costPrice: null,
            lowStockThreshold: 3,
            isActive: true,
            sortOrder: fields.length,
        });

        setSelectedSize("");
        setSelectedColor("");
    }

    function toggleVariant(index: number) {
        const currentValue = getValues(`variants.${index}.isActive`);

        setValue(`variants.${index}.isActive`, !currentValue, {
            shouldDirty: true,
            shouldValidate: true,
        });
    }

    if (loading) {
        return (
            <section className="rounded-2xl border border-border bg-card p-6">
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <LoaderCircle className="size-4 animate-spin" />
                    Loading variant options...
                </div>
            </section>
        );
    }

    if (loadError) {
        return (
            <section className="rounded-2xl border border-border bg-card p-6">
                <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 size-5 text-destructive" />
                    <div>
                        <p className="font-medium">Could not load variant options</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {loadError}
                        </p>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="mt-3 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4"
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
                        Manage product combinations, SKU details and pricing.
                        Existing inventory quantities are protected.
                    </p>
                </div>

                <div className="rounded-xl border border-border px-4 py-3">
                    <p className="text-xs text-muted-foreground">Total variants</p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums">
                        {fields.length}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        {currentVariants.filter((item) => item.isActive).length} active
                    </p>
                </div>
            </div>

            {/* Add a new combination */}
            <div className="space-y-4 rounded-xl border border-dashed border-border p-4 sm:p-5">
                <div>
                    <h3 className="text-sm font-semibold">Add a new variant</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Choose a size and colour combination that doesn't already exist.
                    </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                    <select
                        value={selectedSize}
                        onChange={(event) => setSelectedSize(event.target.value)}
                        className={inputClassName}
                    >
                        <option value="">Choose size</option>
                        {sizes.map((size) => (
                            <option key={size.id} value={size.id}>
                                {size.name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={selectedColor}
                        onChange={(event) => setSelectedColor(event.target.value)}
                        className={inputClassName}
                    >
                        <option value="">Choose colour</option>
                        {colors.map((color) => (
                            <option key={color.id} value={color.id}>
                                {color.name}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        onClick={addVariant}
                        disabled={!selectedSize || !selectedColor}
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#454C32] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#353B28] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <Plus className="size-4" />
                        Add variant
                    </button>
                </div>
            </div>

            {/* Existing and newly added variants */}
            <div className="space-y-4">
                {fields.map((field, index) => {
                    const variant = currentVariants[index];
                    const size = sizes.find((item) => item.id === variant?.sizeId);
                    const color = colors.find((item) => item.id === variant?.colorId);
                    const isActive = variant?.isActive ?? true;
                    const variantError = errors.variants?.[index];

                    return (
                        <article
                            key={field.fieldKey}
                            className={`space-y-5 rounded-xl border p-4 transition sm:p-5 ${isActive
                                    ? "border-border bg-background"
                                    : "border-dashed border-border bg-muted/30"
                                }`}
                        >
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="font-semibold">
                                            {size?.name ?? "Size"} / {color?.name ?? "Colour"}
                                        </h3>
                                        {field.id && (
                                            <span className="rounded-full bg-muted px-2 py-1 text-[10px] font-medium text-muted-foreground">
                                                Existing variant
                                            </span>
                                        )}
                                        <span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${isActive
                                                ? "bg-emerald-50 text-emerald-700"
                                                : "bg-neutral-200 text-neutral-600"
                                            }`}>
                                            {isActive ? "Active" : "Inactive"}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Variant {String(index + 1).padStart(2, "0")}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => toggleVariant(index)}
                                    className="inline-flex items-center gap-2 self-start rounded-lg border border-border px-3 py-2 text-xs font-medium transition hover:bg-muted"
                                >
                                    {isActive ? (
                                        <ToggleRight className="size-4 text-emerald-700" />
                                    ) : (
                                        <ToggleLeft className="size-4 text-muted-foreground" />
                                    )}
                                    {isActive ? "Deactivate variant" : "Reactivate variant"}
                                </button>
                            </div>

                            <input
                                type="hidden"
                                {...register(`variants.${index}.id`)}
                            />

                            <input
                                type="hidden"
                                {...register(`variants.${index}.sizeId`)}
                            />

                            <input
                                type="hidden"
                                {...register(`variants.${index}.colorId`)}
                            />

                            <input
                                type="hidden"
                                {...register(`variants.${index}.isActive`)}
                            />

                            <input
                                type="hidden"
                                {...register(`variants.${index}.sortOrder`, {
                                    valueAsNumber: true,
                                })}
                            />

                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                                    <label className="text-xs font-medium">SKU</label>
                                    <input
                                        {...register(`variants.${index}.sku`)}
                                        className={inputClassName}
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
                                        Selling price (₹)
                                    </label>
                                    <input
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        {...register(`variants.${index}.price`, {
                                            valueAsNumber: true,
                                        })}
                                        className={inputClassName}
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
                                        className={inputClassName}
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
                                        className={inputClassName}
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
                                        Low-stock threshold
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        {...register(
                                            `variants.${index}.lowStockThreshold`,
                                            { valueAsNumber: true },
                                        )}
                                        className={inputClassName}
                                    />
                                    {variantError?.lowStockThreshold?.message && (
                                        <p className="text-xs text-destructive">
                                            {variantError.lowStockThreshold.message}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-medium">
                                        Current stock
                                    </label>
                                    <div className="flex min-h-10 items-center rounded-lg border border-border bg-muted/50 px-3 text-sm font-semibold tabular-nums">
                                        {field.id
                                            ? stockByVariantId[field.id] ?? 0
                                            : 0}
                                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                                            units
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {!isActive && (
                                <p className="rounded-lg bg-muted px-3 py-2 text-xs leading-5 text-muted-foreground">
                                    This variant will be deactivated when you save.
                                    Its inventory and historical records will be preserved.
                                </p>
                            )}

                            {!field.id && (
                                <p className="rounded-lg bg-[#F7F8F3] px-3 py-2 text-xs leading-5 text-[#555C43]">
                                    New variant — inventory will be created with zero stock.
                                </p>
                            )}

                            {variantError?.root?.message && (
                                <p className="text-xs text-destructive">
                                    {variantError.root.message}
                                </p>
                            )}
                        </article>
                    );
                })}
            </div>

            {fields.length === 0 && (
                <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                    No variants found. Add a size and colour combination above.
                </p>
            )}

            <div className="rounded-xl bg-muted/50 p-4">
                <p className="text-sm font-medium">Inventory protection</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Current stock is read-only here. Variant editing never adjusts
                    stock quantities or creates stock movements. Use inventory
                    management for stock adjustments.
                </p>
            </div>
        </section>
    );
}
