
"use client";

import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
    AlertCircle,
    ArrowLeft,
    Check,
    ImagePlus,
    LoaderCircle,
} from "lucide-react";
import Link from "next/link";
import { z } from "zod";

import { createProductSchema } from "@/lib/validations/product";
import { ProductInformation } from "./product-information";
import { ProductVariants } from "./product-variants";

type ProductFormInput = z.input<typeof createProductSchema>;
type ProductFormOutput = z.output<typeof createProductSchema>;

type Category = {
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
};

type CreatedProduct = {
    id: string;
    name: string;
    slug: string;
};

export function ProductCreate() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [categoriesLoading, setCategoriesLoading] = useState(true);
    const [categoryError, setCategoryError] = useState("");

    const [submitError, setSubmitError] = useState("");
    const [createdProduct, setCreatedProduct] =
        useState<CreatedProduct | null>(null);

    const form = useForm<
        ProductFormInput,
        unknown,
        ProductFormOutput
    >({
        resolver: zodResolver(createProductSchema),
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
            variants: [],
        },
    });

    useEffect(() => {
        const controller = new AbortController();

        async function loadCategories() {
            try {
                setCategoriesLoading(true);
                setCategoryError("");

                const response = await fetch(
                    "/api/admin/categories?isActive=true",
                    {
                        method: "GET",
                        cache: "no-store",
                        signal: controller.signal,
                    },
                );

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.message || "Unable to load categories.",
                    );
                }

                setCategories(result.categories ?? []);
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") {
                    return;
                }

                setCategoryError(
                    error instanceof Error
                        ? error.message
                        : "Something went wrong while loading categories.",
                );
            } finally {
                if (!controller.signal.aborted) {
                    setCategoriesLoading(false);
                }
            }
        }

        loadCategories();

        return () => controller.abort();
    }, []);

    async function handleCreateProduct(data: ProductFormOutput) {
        setSubmitError("");

        try {
            const response = await fetch("/api/admin/products", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(data),
            });

            const result = await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(
                    result?.message || "Unable to create the product.",
                );
            }

            const product = result?.product;

            if (!product?.id) {
                throw new Error(
                    "The product was created, but the server did not return its ID. Please verify the product in the product listing before trying again.",
                );
            }

            setCreatedProduct({
                id: product.id,
                name: product.name ?? data.name,
                slug: product.slug ?? data.slug,
            });
        } catch (error) {
            setSubmitError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong while creating the product.",
            );
        }
    }

    const productName = form.watch("name");

    return (
        <FormProvider {...form}>
            <div className="mx-auto w-full max-w-360 space-y-8 pb-12">
                {/* Page heading */}
                <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                    <div className="space-y-3">
                        <Link
                            href="/admin/products"
                            className="inline-flex items-center gap-2 text-sm text-neutral-500 transition-colors hover:text-[#454C32]"
                        >
                            <ArrowLeft size={16} />
                            Back to products
                        </Link>

                        <div>
                            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#74785E]">
                                Product management / New product
                            </p>

                            <h1 className="text-3xl font-semibold tracking-tight text-[#282B22] sm:text-4xl">
                                Create a product
                            </h1>

                            <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">
                                Give your next collection its identity.
                                Add the essential details before configuring
                                its variants and imagery.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 self-start rounded-full border border-[#E5E5D9] bg-[#F8F8F3] px-3 py-2 sm:self-auto">
                        <span className="h-2 w-2 rounded-full bg-[#858B69]" />
                        <span className="text-xs font-medium text-[#555B42]">
                            {createdProduct
                                ? "Draft product · Created"
                                : "New product · Unsaved"}
                        </span>
                    </div>
                </div>

                {/* Creation progress */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                        { number: "01", label: "Information", active: true },
                        { number: "02", label: "Variants", active: false },
                        { number: "03", label: "Images", active: false },
                        { number: "04", label: "Review", active: false },
                    ].map((step) => (
                        <div
                            key={step.number}
                            className={`flex items-center gap-3 rounded-xl border p-3 ${step.active
                                ? "border-[#858B69]/40 bg-[#F4F5ED]"
                                : "border-neutral-200 bg-white"
                                }`}
                        >
                            <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${step.active
                                    ? "bg-[#454C32] text-white"
                                    : "bg-neutral-100 text-neutral-400"
                                    }`}
                            >
                                {step.number}
                            </span>

                            <span
                                className={`text-sm font-medium ${step.active
                                    ? "text-[#454C32]"
                                    : "text-neutral-400"
                                    }`}
                            >
                                {step.label}
                            </span>
                        </div>
                    ))}
                </div>

                {createdProduct ? (
                    /* Product creation success */
                    <div className="rounded-2xl border border-[#DDE3D2] bg-[#F7F8F3] p-6 sm:p-8">
                        <div className="flex size-12 items-center justify-center rounded-full bg-[#E6EBDD]">
                            <Check className="size-6 text-[#454C32]" />
                        </div>

                        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#747B54]">
                            Draft successfully created
                        </p>

                        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#282B22]">
                            {createdProduct.name}
                        </h2>

                        <p className="mt-2 text-sm text-neutral-500">
                            Your product and its variants have been saved.
                            You can now continue with product imagery.
                        </p>

                        <div className="mt-6 grid gap-3 rounded-xl border border-[#E5E5D9] bg-white p-4 sm:grid-cols-2">
                            <div>
                                <p className="text-xs text-neutral-400">
                                    Product ID
                                </p>
                                <p className="mt-1 break-all text-sm font-medium text-[#292C23]">
                                    {createdProduct.id}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-neutral-400">
                                    Product slug
                                </p>
                                <p className="mt-1 break-all text-sm font-medium text-[#292C23]">
                                    {createdProduct.slug}
                                </p>
                            </div>
                        </div>

                        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                            <Link
                                href={`/admin/products/${createdProduct.id}/images`}
                                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#454C32] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#353B28]"
                            >
                                <ImagePlus size={17} />
                                Upload product images
                                <ArrowLeft className="size-4 rotate-180" />
                            </Link>

                            <Link
                                href={`/admin/products/${createdProduct.id}`}
                                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-neutral-200 bg-white px-5 py-3 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
                            >
                                View product details
                            </Link>

                            <Link
                                href="/admin/products"
                                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-neutral-200 bg-white px-5 py-3 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
                            >
                                Back to products
                            </Link>
                        </div>

                        <p className="mt-5 text-xs leading-5 text-neutral-500">
                            Your draft is saved. Continue to the image studio to upload,
                            organise and select the primary product image.
                        </p>

                    </div>
                ) : (
                    <form
                        onSubmit={form.handleSubmit(handleCreateProduct)}
                        className="space-y-6"
                    >
                        {/* Product information and variants */}
                        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
                            <div className="min-w-0 space-y-6">
                                {categoryError && (
                                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                        <span>{categoryError}</span>
                                        <button
                                            type="button"
                                            onClick={() => window.location.reload()}
                                            className="font-semibold underline underline-offset-4"
                                        >
                                            Reload page
                                        </button>
                                    </div>
                                )}

                                <ProductInformation
                                    categories={categories}
                                    categoriesLoading={categoriesLoading}
                                />

                                <ProductVariants />
                            </div>

                            {/* Side information */}
                            <aside className="space-y-4">
                                <div className="rounded-2xl border border-[#E8E7DE] bg-[#F8F8F3] p-5">
                                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#777B62]">
                                        Product preview
                                    </p>

                                    <div className="mt-5 flex aspect-4/3 items-center justify-center rounded-xl border border-dashed border-[#D6D7C9] bg-[#F0F0E8]">
                                        <div className="text-center">
                                            <span className="text-3xl font-semibold tracking-[0.22em] text-[#454C32]">
                                                PATO
                                            </span>
                                            <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-neutral-400">
                                                Product preview
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-4">
                                        <p className="text-sm font-semibold text-[#292C23]">
                                            {productName?.trim() ||
                                                "Your product name"}
                                        </p>
                                        <p className="mt-1 text-xs text-neutral-500">
                                            Product details will appear here
                                            as you complete the form.
                                        </p>
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-neutral-200 bg-white p-5">
                                    <div className="flex items-center gap-2">
                                        <Check
                                            size={16}
                                            className="text-[#747B54]"
                                        />
                                        <p className="text-sm font-semibold text-[#292C23]">
                                            Before you continue
                                        </p>
                                    </div>

                                    <ul className="mt-4 space-y-3 text-xs leading-5 text-neutral-500">
                                        <li>
                                            Choose the correct product category.
                                        </li>
                                        <li>
                                            Keep the product name and slug unique.
                                        </li>
                                        <li>
                                            Add at least one size and colour
                                            combination in the variants section.
                                        </li>
                                        <li>
                                            Review all variant prices and
                                            initial stock quantities.
                                        </li>
                                    </ul>
                                </div>
                            </aside>
                        </div>

                        {/* Submission error */}
                        {submitError && (
                            <div
                                role="alert"
                                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                            >
                                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                                <p>{submitError}</p>
                            </div>
                        )}

                        {/* Submit action */}
                        <div className="flex flex-col gap-4 border-t border-neutral-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
                            <p className="max-w-md text-xs leading-5 text-neutral-500">
                                Your product will be created as a draft.
                                You can add images and review everything
                                before publishing.
                            </p>

                            <button
                                type="submit"
                                disabled={form.formState.isSubmitting}
                                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#454C32] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#353B28] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {form.formState.isSubmitting ? (
                                    <>
                                        <LoaderCircle className="size-4 animate-spin" />
                                        Creating product...
                                    </>
                                ) : (
                                    <>
                                        Create draft product
                                        <ArrowLeft className="size-4 rotate-180" />
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </FormProvider>
    );
}
