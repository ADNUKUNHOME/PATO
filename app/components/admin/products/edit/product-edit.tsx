
"use client";

import { useCallback, useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import {
    AlertCircle,
    ArrowLeft,
    LoaderCircle,
    RefreshCw,
    Save,
} from "lucide-react";

import { updateProductSchema } from "@/lib/validations/product";
import { ProductInformation } from "./product-information";
import { ProductVariants } from "./product-variants";

type ProductFormInput = z.input<typeof updateProductSchema>;
type ProductFormOutput = z.output<typeof updateProductSchema>;

type Category = {
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
};

type ProductVariant = {
    id: string;
    sku: string;
    sizeId: string;
    colorId: string;
    price: number | string;
    compareAtPrice: number | string | null;
    costPrice: number | string | null;
    isActive: boolean;
    sortOrder: number;
    inventory: {
        quantity: number;
        lowStockThreshold: number;
    } | null;
};

type Product = {
    id: string;
    name: string;
    slug: string;
    status: "DRAFT" | "ACTIVE" | "ARCHIVED";
    shortDescription: string | null;
    description: string | null;
    gender: "MEN" | "WOMEN" | "UNISEX";
    categoryId: string;
    material: string | null;
    fit: string | null;
    careInstructions: string | null;
    seoTitle: string | null;
    seoDescription: string | null;
    variants: ProductVariant[];
};

type ProductResponse = {
    message?: string;
    product?: Product;
};

type CategoriesResponse = {
    message?: string;
    categories?: Category[];
};

type ProductEditProps = {
    productId: string;
};

function getProductFormValues(product: Product): ProductFormInput {
    return {
        name: product.name,
        slug: product.slug,
        shortDescription: product.shortDescription ?? "",
        description: product.description ?? "",
        gender: product.gender,
        categoryId: product.categoryId,
        material: product.material ?? "",
        fit: product.fit ?? "",
        careInstructions: product.careInstructions ?? "",
        seoTitle: product.seoTitle ?? "",
        seoDescription: product.seoDescription ?? "",

        variants: product.variants.map((variant, index) => ({
            id: variant.id,
            sku: variant.sku,
            sizeId: variant.sizeId,
            colorId: variant.colorId,
            price: Number(variant.price),
            compareAtPrice:
                variant.compareAtPrice == null
                    ? null
                    : Number(variant.compareAtPrice),
            costPrice:
                variant.costPrice == null
                    ? null
                    : Number(variant.costPrice),
            lowStockThreshold: variant.inventory?.lowStockThreshold ?? 3,
            isActive: variant.isActive,
            sortOrder: variant.sortOrder ?? index,
        })),
    };
}

function getFirstErrorMessage(value: unknown): string | undefined {
    if (!value || typeof value !== "object") return undefined;

    const record = value as Record<string, unknown>;

    if (typeof record.message === "string") {
        return record.message;
    }

    for (const nested of Object.values(record)) {
        const message = getFirstErrorMessage(nested);

        if (message) return message;
    }

    return undefined;
}

export function ProductEdit({ productId }: ProductEditProps) {
    const [product, setProduct] = useState<Product | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [retryCount, setRetryCount] = useState(0);

    const form = useForm<
        ProductFormInput,
        unknown,
        ProductFormOutput
    >({
        resolver: zodResolver(updateProductSchema),
        mode: "onBlur",
        defaultValues: {
            name: "",
            slug: "",
            shortDescription: "",
            description: "",
            gender: "MEN",
            categoryId: "",
            material: "",
            fit: "",
            careInstructions: "",
            seoTitle: "",
            seoDescription: "",
        },
    });

    const loadProduct = useCallback(
        async (signal: AbortSignal) => {
            try {
                setLoading(true);
                setError("");

                const [productResponse, categoriesResponse] =
                    await Promise.all([
                        fetch(`/api/admin/products/${productId}`, {
                            cache: "no-store",
                            signal,
                        }),
                        fetch("/api/admin/categories", {
                            cache: "no-store",
                            signal,
                        }),
                    ]);

                const [productData, categoriesData] = await Promise.all([
                    productResponse.json() as Promise<ProductResponse>,
                    categoriesResponse.json() as Promise<CategoriesResponse>,
                ]);

                if (!productResponse.ok) {
                    throw new Error(
                        productData.message || "Unable to load this product.",
                    );
                }

                if (!categoriesResponse.ok) {
                    throw new Error(
                        categoriesData.message || "Unable to load categories.",
                    );
                }

                if (!productData.product) {
                    throw new Error("Product information was not returned.");
                }

                const loadedProduct = productData.product;

                setProduct(loadedProduct);
                setCategories(categoriesData.categories ?? []);

                form.reset(getProductFormValues(loadedProduct));
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") {
                    return;
                }

                setError(
                    error instanceof Error
                        ? error.message
                        : "Something went wrong while loading the product.",
                );
            } finally {
                if (!signal.aborted) {
                    setLoading(false);
                }
            }
        },
        [productId, form],
    );

    useEffect(() => {
        const controller = new AbortController();

        loadProduct(controller.signal);

        return () => controller.abort();
    }, [loadProduct, retryCount]);

    async function handleUpdate(data: ProductFormOutput) {
        setSubmitError("");
        setSuccessMessage("");

        try {
            const response = await fetch(`/api/admin/products/${productId}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(data),
            });

            const result = await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(
                    result?.message || "Unable to update this product.",
                );
            }

            if (result?.product) {
                const updatedProduct = result.product as Product;

                setProduct(updatedProduct);
                form.reset(getProductFormValues(updatedProduct));
            } else {
                form.reset(data);
            }

            setSuccessMessage("Product and variants updated successfully.");
        } catch (error) {
            setSubmitError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong while updating the product.",
            );
        }
    }

    if (loading) {
        return (
            <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
                <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                    Loading product information...
                </p>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="mx-auto max-w-xl py-16">
                <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
                    <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10">
                        <AlertCircle className="size-5 text-destructive" />
                    </div>

                    <h1 className="mt-5 text-xl font-semibold tracking-tight">
                        Could not load product
                    </h1>

                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        {error || "The requested product could not be found."}
                    </p>

                    <div className="mt-6 flex flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={() => setRetryCount((count) => count + 1)}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#354334] px-4 py-2.5 text-sm font-medium text-[#F2EFE5] transition hover:bg-[#293528]"
                        >
                            <RefreshCw className="size-4" />
                            Try again
                        </button>

                        <Link
                            href="/admin/products"
                            className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
                        >
                            <ArrowLeft className="size-4" />
                            Back to products
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const stockByVariantId = Object.fromEntries(
        product.variants.map((variant) => [
            variant.id,
            variant.inventory?.quantity ?? 0,
        ]),
    );

    return (
        <FormProvider {...form}>
            <div className="mx-auto w-full max-w-360 space-y-8 pb-12">
                {/* Page heading */}
                <div>
                    <Link
                        href={`/admin/products/${product.id}`}
                        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
                    >
                        <ArrowLeft className="size-4" />
                        Back to product
                    </Link>

                    <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                                Product management / Edit product
                            </p>

                            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                                Edit product
                            </h1>

                            <p className="mt-2 text-sm text-muted-foreground">
                                Update the information that defines this product.
                            </p>
                        </div>

                        <span className="w-fit rounded-full border border-border px-3 py-1.5 text-xs font-medium">
                            {product.status}
                        </span>
                    </div>
                </div>

                {/* Product identity */}
                <div className="rounded-2xl border border-[#E8E7DE] bg-[#F8F8F3] p-5 sm:p-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#777B62]">
                        Currently editing
                    </p>

                    <h2 className="mt-2 text-lg font-semibold text-[#292C23]">
                        {product.name}
                    </h2>

                    <p className="mt-1 text-sm text-neutral-500">
                        /{product.slug}
                    </p>
                </div>

                <form
                    onSubmit={form.handleSubmit(
                        handleUpdate,
                        (errors) => {
                            setSubmitError(
                                getFirstErrorMessage(errors) ??
                                "Please check the form. Some fields contain invalid values."
                            );
                        }
                    )}
                    className="space-y-6"
                >
                    <ProductInformation
                        categories={categories}
                        categoriesLoading={false}
                    />

                    <ProductVariants
                        stockByVariantId={stockByVariantId}
                    />

                    {/* Submission feedback */}
                    {submitError && (
                        <div
                            role="alert"
                            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                        >
                            <AlertCircle className="mt-0.5 size-4 shrink-0" />
                            <p>{submitError}</p>
                        </div>
                    )}

                    {successMessage && (
                        <div
                            role="status"
                            className="flex items-center gap-3 rounded-xl border border-[#DDE3D2] bg-[#F7F8F3] px-4 py-3 text-sm text-[#454C32]"
                        >
                            <span className="flex size-6 items-center justify-center rounded-full bg-[#E6EBDD]">
                                <Save className="size-3.5" />
                            </span>
                            {successMessage}
                        </div>
                    )}

                    {/* Save action */}
                    <div className="flex flex-col gap-4 border-t border-neutral-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
                        <p className="max-w-md text-xs leading-5 text-neutral-500">
                            Product information and variant details will be updated.
                            Existing stock quantities, stock movements and product images
                            will remain unchanged.
                        </p>

                        <button
                            type="submit"
                            disabled={
                                form.formState.isSubmitting ||
                                !form.formState.isDirty
                            }
                            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#454C32] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#353B28] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {form.formState.isSubmitting ? (
                                <>
                                    <LoaderCircle className="size-4 animate-spin" />
                                    Saving changes...
                                </>
                            ) : (
                                <>
                                    <Save className="size-4" />
                                    Save Changes
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </FormProvider>
    );
}
