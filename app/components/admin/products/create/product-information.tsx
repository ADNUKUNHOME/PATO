
"use client";

import { useState } from "react";
import { useFormContext } from "react-hook-form";
import { z } from "zod";
import { createProductSchema } from "@/lib/validations/product";

type ProductFormInput = z.input<typeof createProductSchema>;


type Category = {
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
};

type ProductInformationProps = {
    categories: Category[];
    categoriesLoading: boolean;
};

function createSlug(value: string) {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function FieldError({ message }: { message?: string }) {
    if (!message) return null;

    return (
        <p className="mt-1.5 text-xs font-medium text-red-600">
            {message}
        </p>
    );
}

const inputClass =
    "mt-2 h-11 w-full rounded-xl border border-[#E4E4DA] bg-white px-3.5 text-sm text-[#292C23] outline-none transition placeholder:text-neutral-400 hover:border-[#C8CBB9] focus:border-[#747B54] focus:ring-2 focus:ring-[#747B54]/10";

const textareaClass =
    "mt-2 w-full resize-y rounded-xl border border-[#E4E4DA] bg-white px-3.5 py-3 text-sm leading-6 text-[#292C23] outline-none transition placeholder:text-neutral-400 hover:border-[#C8CBB9] focus:border-[#747B54] focus:ring-2 focus:ring-[#747B54]/10";

const labelClass =
    "text-[13px] font-medium text-[#373A30]";

export function ProductInformation({
    categories,
    categoriesLoading,
}: ProductInformationProps) {
    const {
        register,
        setValue,
        watch,
        formState: { errors },
    } = useFormContext<ProductFormInput>();

    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

    const name = watch("name") ?? "";
    const shortDescription = watch("shortDescription") ?? "";
    const seoDescription = watch("seoDescription") ?? "";

    const nameField = register("name");
    const slugField = register("slug");

    return (
        <section className="overflow-hidden rounded-2xl border border-[#E8E7DE] bg-white">
            {/* Section heading */}
            <div className="border-b border-[#ECECE5] px-5 py-5 sm:px-7">
                <div className="flex items-start gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0F1E9] text-sm font-semibold text-[#50583B]">
                        01
                    </span>

                    <div>
                        <h2 className="text-lg font-semibold tracking-tight text-[#292C23]">
                            Product information
                        </h2>
                        <p className="mt-1 text-sm leading-5 text-neutral-500">
                            Start with the essential details that define
                            this product.
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-8 p-5 sm:p-7">
                {/* Identity */}
                <div className="space-y-5">
                    <div>
                        <h3 className="text-sm font-semibold text-[#34372D]">
                            General information
                        </h3>
                        <p className="mt-1 text-xs text-neutral-500">
                            Give this product a name and a unique web address.
                        </p>
                    </div>

                    <div>
                        <label htmlFor="product-name" className={labelClass}>
                            Product name <span className="text-red-500">*</span>
                        </label>

                        <input
                            id="product-name"
                            {...nameField}
                            onChange={(event) => {
                                nameField.onChange(event);

                                if (!slugManuallyEdited) {
                                    setValue(
                                        "slug",
                                        createSlug(event.target.value),
                                        {
                                            shouldDirty: true,
                                            shouldValidate: true,
                                        },
                                    );
                                }
                            }}
                            placeholder="e.g. Essential Cotton T-shirt"
                            maxLength={200}
                            className={inputClass}
                            aria-invalid={Boolean(errors.name)}
                        />

                        <FieldError
                            message={errors.name?.message as string | undefined}
                        />
                    </div>

                    <div>
                        <label htmlFor="product-slug" className={labelClass}>
                            Product slug <span className="text-red-500">*</span>
                        </label>

                        <div className="mt-2 flex overflow-hidden rounded-xl border border-[#E4E4DA] bg-white transition focus-within:border-[#747B54] focus-within:ring-2 focus-within:ring-[#747B54]/10">
                            <span className="flex shrink-0 items-center border-r border-[#EAEAE2] bg-[#F8F8F4] px-3 text-xs text-neutral-500">
                                /products/
                            </span>

                            <input
                                id="product-slug"
                                {...slugField}
                                onChange={(event) => {
                                    setSlugManuallyEdited(true);

                                    const value = createSlug(
                                        event.target.value,
                                    );

                                    setValue("slug", value, {
                                        shouldDirty: true,
                                        shouldValidate: true,
                                    });
                                }}
                                placeholder="essential-cotton-t-shirt"
                                maxLength={200}
                                className="h-11 min-w-0 flex-1 bg-transparent px-3 text-sm text-[#292C23] outline-none placeholder:text-neutral-400"
                                aria-invalid={Boolean(errors.slug)}
                            />
                        </div>

                        <FieldError
                            message={errors.slug?.message as string | undefined}
                        />

                        <p className="mt-1.5 text-xs text-neutral-400">
                            Generated automatically. You can edit it anytime
                            before creating the product.
                        </p>
                    </div>
                </div>

                <div className="h-px bg-[#EEEEEA]" />

                {/* Classification */}
                <div className="space-y-5">
                    <div>
                        <h3 className="text-sm font-semibold text-[#34372D]">
                            Product classification
                        </h3>
                        <p className="mt-1 text-xs text-neutral-500">
                            Organize your product for the right collection.
                        </p>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="product-gender" className={labelClass}>
                                Collection <span className="text-red-500">*</span>
                            </label>

                            <select
                                id="product-gender"
                                {...register("gender")}
                                className={inputClass}
                            >
                                <option value="MEN">Men</option>
                                <option value="WOMEN">Women</option>
                                <option value="UNISEX">Unisex</option>
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="product-category"
                                className={labelClass}
                            >
                                Category <span className="text-red-500">*</span>
                            </label>

                            <select
                                id="product-category"
                                {...register("categoryId")}
                                disabled={categoriesLoading}
                                className={`${inputClass} disabled:cursor-not-allowed disabled:bg-neutral-50 disabled:text-neutral-400`}
                            >
                                <option value="">
                                    {categoriesLoading
                                        ? "Loading categories..."
                                        : "Select a category"}
                                </option>

                                {categories.map((category) => (
                                    <option
                                        key={category.id}
                                        value={category.id}
                                    >
                                        {category.name}
                                    </option>
                                ))}
                            </select>

                            <FieldError
                                message={
                                    errors.categoryId?.message as
                                    | string
                                    | undefined
                                }
                            />

                            {!categoriesLoading &&
                                categories.length === 0 && (
                                    <p className="mt-1.5 text-xs text-amber-600">
                                        No active categories found. Create an
                                        active category before continuing.
                                    </p>
                                )}
                        </div>
                    </div>
                </div>

                <div className="h-px bg-[#EEEEEA]" />

                {/* Descriptions */}
                <div className="space-y-5">
                    <div>
                        <h3 className="text-sm font-semibold text-[#34372D]">
                            Product description
                        </h3>
                        <p className="mt-1 text-xs text-neutral-500">
                            Describe the product clearly for your customers.
                        </p>
                    </div>

                    <div>
                        <div className="flex items-center justify-between gap-3">
                            <label
                                htmlFor="short-description"
                                className={labelClass}
                            >
                                Short description
                            </label>

                            <span className="text-[11px] tabular-nums text-neutral-400">
                                {shortDescription.length}/500
                            </span>
                        </div>

                        <textarea
                            id="short-description"
                            {...register("shortDescription")}
                            rows={3}
                            maxLength={500}
                            placeholder="A concise introduction to this product..."
                            className={textareaClass}
                        />

                        <FieldError
                            message={
                                errors.shortDescription?.message as
                                | string
                                | undefined
                            }
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="full-description"
                            className={labelClass}
                        >
                            Full description
                        </label>

                        <textarea
                            id="full-description"
                            {...register("description")}
                            rows={6}
                            placeholder="Tell customers more about the design, feel, construction and details..."
                            className={textareaClass}
                        />

                        <p className="mt-1.5 text-xs text-neutral-400">
                            You can add richer product content in a later
                            enhancement.
                        </p>
                    </div>
                </div>

                <div className="h-px bg-[#EEEEEA]" />

                {/* Specifications */}
                <div className="space-y-5">
                    <div>
                        <h3 className="text-sm font-semibold text-[#34372D]">
                            Product specifications
                        </h3>
                        <p className="mt-1 text-xs text-neutral-500">
                            Add useful information about the product.
                        </p>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="product-material" className={labelClass}>
                                Material
                            </label>

                            <input
                                id="product-material"
                                {...register("material")}
                                placeholder="e.g. 100% Cotton"
                                className={inputClass}
                            />
                        </div>

                        <div>
                            <label htmlFor="product-fit" className={labelClass}>
                                Fit
                            </label>

                            <input
                                id="product-fit"
                                {...register("fit")}
                                placeholder="e.g. Relaxed Fit"
                                className={inputClass}
                            />
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="care-instructions"
                            className={labelClass}
                        >
                            Care instructions
                        </label>

                        <textarea
                            id="care-instructions"
                            {...register("careInstructions")}
                            rows={3}
                            placeholder="e.g. Machine wash cold. Do not bleach. Dry in shade."
                            className={textareaClass}
                        />
                    </div>
                </div>

                <div className="h-px bg-[#EEEEEA]" />

                {/* SEO */}
                <div className="space-y-5">
                    <div>
                        <h3 className="text-sm font-semibold text-[#34372D]">
                            Search engine optimization
                        </h3>
                        <p className="mt-1 text-xs text-neutral-500">
                            Optional metadata to help search engines understand
                            your product.
                        </p>
                    </div>

                    <div>
                        <label htmlFor="seo-title" className={labelClass}>
                            SEO title
                        </label>

                        <input
                            id="seo-title"
                            {...register("seoTitle")}
                            maxLength={200}
                            placeholder="Search result title"
                            className={inputClass}
                        />
                    </div>

                    <div>
                        <div className="flex items-center justify-between gap-3">
                            <label
                                htmlFor="seo-description"
                                className={labelClass}
                            >
                                SEO description
                            </label>

                            <span className="text-[11px] tabular-nums text-neutral-400">
                                {seoDescription.length}/320
                            </span>
                        </div>

                        <textarea
                            id="seo-description"
                            {...register("seoDescription")}
                            rows={3}
                            maxLength={320}
                            placeholder="A short description for search engine results..."
                            className={textareaClass}
                        />

                        <FieldError
                            message={
                                errors.seoDescription?.message as
                                | string
                                | undefined
                            }
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}
