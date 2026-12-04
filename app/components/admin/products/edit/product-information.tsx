
"use client";

import { useFormContext } from "react-hook-form";
import { z } from "zod";

import { updateProductSchema } from "@/lib/validations/product";

type ProductFormInput = z.input<typeof updateProductSchema>;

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

const inputClass =
    "mt-2 h-11 w-full rounded-xl border border-[#E4E4DA] bg-white px-3.5 text-sm text-[#292C23] outline-none transition placeholder:text-neutral-400 hover:border-[#C8CBB9] focus:border-[#747B54] focus:ring-2 focus:ring-[#747B54]/10";

const textareaClass =
    "mt-2 w-full resize-y rounded-xl border border-[#E4E4DA] bg-white px-3.5 py-3 text-sm leading-6 text-[#292C23] outline-none transition placeholder:text-neutral-400 hover:border-[#C8CBB9] focus:border-[#747B54] focus:ring-2 focus:ring-[#747B54]/10";

const labelClass = "text-[13px] font-medium text-[#373A30]";

function FieldError({ message }: { message?: string }) {
    if (!message) return null;

    return (
        <p className="mt-1.5 text-xs font-medium text-red-600">
            {message}
        </p>
    );
}

export function ProductInformation({
    categories,
    categoriesLoading,
}: ProductInformationProps) {
    const {
        register,
        watch,
        formState: { errors },
    } = useFormContext<ProductFormInput>();

    const shortDescription = watch("shortDescription") ?? "";
    const seoDescription = watch("seoDescription") ?? "";

    return (
        <section className="overflow-hidden rounded-2xl border border-[#E8E7DE] bg-white">
            <div className="border-b border-[#ECECE5] px-5 py-5 sm:px-7">
                <div className="flex items-start gap-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F0F1E9] text-sm font-semibold text-[#50583B]">
                        01
                    </span>

                    <div>
                        <h2 className="text-lg font-semibold tracking-tight text-[#292C23]">
                            Product information
                        </h2>
                        <p className="mt-1 text-sm leading-5 text-neutral-500">
                            Update the essential details that define this product.
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-8 p-5 sm:p-7">
                {/* General information */}
                <div className="space-y-5">
                    <div>
                        <h3 className="text-sm font-semibold text-[#34372D]">
                            General information
                        </h3>
                        <p className="mt-1 text-xs text-neutral-500">
                            Update the product name and its web address.
                        </p>
                    </div>

                    <div>
                        <label htmlFor="edit-product-name" className={labelClass}>
                            Product name *
                        </label>
                        <input
                            id="edit-product-name"
                            {...register("name")}
                            maxLength={200}
                            className={inputClass}
                            placeholder="Product name"
                            aria-invalid={Boolean(errors.name)}
                        />
                        <FieldError message={errors.name?.message as string | undefined} />
                    </div>

                    <div>
                        <label htmlFor="edit-product-slug" className={labelClass}>
                            Product slug *
                        </label>

                        <div className="mt-2 flex overflow-hidden rounded-xl border border-[#E4E4DA] bg-white focus-within:border-[#747B54] focus-within:ring-2 focus-within:ring-[#747B54]/10">
                            <span className="flex shrink-0 items-center border-r border-[#EAEAE2] bg-[#F8F8F4] px-3 text-xs text-neutral-500">
                                /products/
                            </span>
                            <input
                                id="edit-product-slug"
                                {...register("slug")}
                                maxLength={200}
                                className="h-11 min-w-0 flex-1 bg-transparent px-3 text-sm text-[#292C23] outline-none"
                                placeholder="product-slug"
                                aria-invalid={Boolean(errors.slug)}
                            />
                        </div>

                        <FieldError message={errors.slug?.message as string | undefined} />
                        <p className="mt-1.5 text-xs text-neutral-400">
                            Changing the slug may affect existing product links.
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
                            Manage the collection and category for this product.
                        </p>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="edit-product-gender" className={labelClass}>
                                Collection *
                            </label>
                            <select
                                id="edit-product-gender"
                                {...register("gender")}
                                className={inputClass}
                            >
                                <option value="MEN">Men</option>
                                <option value="WOMEN">Women</option>
                                <option value="UNISEX">Unisex</option>
                            </select>
                            <FieldError message={errors.gender?.message as string | undefined} />
                        </div>

                        <div>
                            <label htmlFor="edit-product-category" className={labelClass}>
                                Category *
                            </label>
                            <select
                                id="edit-product-category"
                                {...register("categoryId")}
                                disabled={categoriesLoading}
                                className={`${inputClass} disabled:cursor-not-allowed disabled:bg-neutral-50`}
                            >
                                <option value="">
                                    {categoriesLoading ? "Loading categories..." : "Select a category"}
                                </option>

                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                        {!category.isActive ? " (Inactive)" : ""}
                                    </option>
                                ))}
                            </select>
                            <FieldError message={errors.categoryId?.message as string | undefined} />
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
                            Keep the product details clear and useful for customers.
                        </p>
                    </div>

                    <div>
                        <div className="flex items-center justify-between gap-3">
                            <label htmlFor="edit-short-description" className={labelClass}>
                                Short description
                            </label>
                            <span className="text-[11px] tabular-nums text-neutral-400">
                                {shortDescription.length}/500
                            </span>
                        </div>
                        <textarea
                            id="edit-short-description"
                            {...register("shortDescription")}
                            rows={3}
                            maxLength={500}
                            className={textareaClass}
                            placeholder="A concise introduction to this product..."
                        />
                        <FieldError message={errors.shortDescription?.message as string | undefined} />
                    </div>

                    <div>
                        <label htmlFor="edit-full-description" className={labelClass}>
                            Full description
                        </label>
                        <textarea
                            id="edit-full-description"
                            {...register("description")}
                            rows={6}
                            className={textareaClass}
                            placeholder="Describe the design, feel, construction and details..."
                        />
                        <FieldError message={errors.description?.message as string | undefined} />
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
                            Update material, fit and care information.
                        </p>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="edit-product-material" className={labelClass}>
                                Material
                            </label>
                            <input
                                id="edit-product-material"
                                {...register("material")}
                                className={inputClass}
                                placeholder="e.g. 100% Cotton"
                            />
                        </div>

                        <div>
                            <label htmlFor="edit-product-fit" className={labelClass}>
                                Fit
                            </label>
                            <input
                                id="edit-product-fit"
                                {...register("fit")}
                                className={inputClass}
                                placeholder="e.g. Relaxed Fit"
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="edit-care-instructions" className={labelClass}>
                            Care instructions
                        </label>
                        <textarea
                            id="edit-care-instructions"
                            {...register("careInstructions")}
                            rows={3}
                            className={textareaClass}
                            placeholder="e.g. Machine wash cold. Do not bleach."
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
                            Update optional search metadata.
                        </p>
                    </div>

                    <div>
                        <label htmlFor="edit-seo-title" className={labelClass}>
                            SEO title
                        </label>
                        <input
                            id="edit-seo-title"
                            {...register("seoTitle")}
                            maxLength={200}
                            className={inputClass}
                            placeholder="Search result title"
                        />
                    </div>

                    <div>
                        <div className="flex items-center justify-between gap-3">
                            <label htmlFor="edit-seo-description" className={labelClass}>
                                SEO description
                            </label>
                            <span className="text-[11px] tabular-nums text-neutral-400">
                                {seoDescription.length}/320
                            </span>
                        </div>
                        <textarea
                            id="edit-seo-description"
                            {...register("seoDescription")}
                            rows={3}
                            maxLength={320}
                            className={textareaClass}
                            placeholder="A short description for search engine results..."
                        />
                        <FieldError message={errors.seoDescription?.message as string | undefined} />
                    </div>
                </div>
            </div>
        </section>
    );
}
