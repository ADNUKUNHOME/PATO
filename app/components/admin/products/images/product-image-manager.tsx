"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
    AlertCircle,
    ArrowLeft,
    ArrowDown,
    ArrowUp,
    Check,
    ImagePlus,
    LoaderCircle,
    RefreshCw,
    Star,
    Trash2,
    UploadCloud,
    X,
} from "lucide-react";

type ProductImage = {
    id: string;
    url: string;
    storageKey: string;
    altText: string | null;
    sortOrder: number;
    isPrimary: boolean;
    variantId: string | null;
    createdAt?: string;
};

type ProductVariant = {
    id: string;
    sku: string;
    size: { name: string };
    color: { name: string };
    images: ProductImage[];
};

type Product = {
    id: string;
    name: string;
    slug: string;
    images: ProductImage[];
    variants: ProductVariant[];
};

type ImageEntry = ProductImage & {
    variantLabel: string;
};

type UploadSignature = {
    signature: string;
    timestamp: number;
    cloudName: string;
    apiKey: string;
    folder: string;
};

type CloudinaryUploadResult = {
    public_id: string;
    secure_url: string;
};

type Props = {
    productId: string;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ProductImageManager({ productId }: Props) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [pageError, setPageError] = useState("");

    const [selectedVariantId, setSelectedVariantId] = useState("");
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState("");
    const [uploadError, setUploadError] = useState("");
    const [actionError, setActionError] = useState("");
    const [busyImageId, setBusyImageId] = useState<string | null>(null);

    const [editingAltText, setEditingAltText] = useState<
        Record<string, string>
    >({});

    const loadProduct = useCallback(async () => {
        try {
            setPageError("");

            const response = await fetch(
                `/api/admin/products/${productId}`,
                {
                    method: "GET",
                    cache: "no-store",
                },
            );

            const result = await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(
                    result?.message || "Unable to load product images.",
                );
            }

            if (!result?.product) {
                throw new Error("The product could not be found.");
            }

            setProduct(result.product as Product);
        } catch (error) {
            setPageError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong while loading the product.",
            );
        } finally {
            setLoading(false);
        }
    }, [productId]);

    useEffect(() => {
        loadProduct();
    }, [loadProduct]);

    const images = useMemo<ImageEntry[]>(() => {
        if (!product) return [];

        const variantLabels = new Map(
            product.variants.map((variant) => [
                variant.id,
                `${variant.color.name} / ${variant.size.name}`,
            ]),
        );

        return product.images
            .map((image) => ({
                ...image,
                variantLabel: image.variantId
                    ? variantLabels.get(image.variantId) ?? "Variant image"
                    : "Product image",
            }))
            .sort((a, b) => {
                if (a.variantId !== b.variantId) {
                    return (a.variantId ?? "").localeCompare(b.variantId ?? "");
                }

                return a.sortOrder - b.sortOrder;
            });
    }, [product]);

    const selectedImages = useMemo(
        () =>
            images.filter(
                (image) => image.variantId === (selectedVariantId || null),
            ),
        [images, selectedVariantId],
    );

    async function uploadFiles(files: FileList | null) {
        if (!files || files.length === 0 || !product) return;

        setUploadError("");
        setActionError("");
        setUploading(true);

        const targetImages = images.filter(
            (image) => image.variantId === (selectedVariantId || null),
        );

        let nextSortOrder =
            targetImages.length > 0
                ? Math.max(...targetImages.map((image) => image.sortOrder)) + 1
                : 0;

        let uploadedCount = 0;
        const errors: string[] = [];

        try {
            for (const file of Array.from(files)) {
                if (!ACCEPTED_TYPES.includes(file.type)) {
                    errors.push(`${file.name}: Use JPG, PNG or WebP.`);
                    continue;
                }

                if (file.size > MAX_FILE_SIZE) {
                    errors.push(`${file.name}: The file exceeds 10 MB.`);
                    continue;
                }

                try {
                    setUploadProgress(
                        `Uploading ${uploadedCount + 1} of ${files.length}: ${file.name}`,
                    );

                    // 1. Request a signed Cloudinary upload.
                    const signatureResponse = await fetch(
                        "/api/admin/products/images/signature",
                        {
                            method: "POST",
                            cache: "no-store",
                        },
                    );

                    const signatureResult = await signatureResponse
                        .json()
                        .catch(() => null);

                    if (!signatureResponse.ok) {
                        throw new Error(
                            signatureResult?.message ||
                            "Unable to prepare the image upload.",
                        );
                    }

                    const signature =
                        signatureResult as UploadSignature;

                    if (
                        !signature.signature ||
                        !signature.cloudName ||
                        !signature.apiKey
                    ) {
                        throw new Error(
                            "The server returned incomplete Cloudinary upload details.",
                        );
                    }

                    // 2. Upload the file directly to Cloudinary.
                    const formData = new FormData();
                    formData.append("file", file);
                    formData.append("api_key", signature.apiKey);
                    formData.append(
                        "timestamp",
                        String(signature.timestamp),
                    );
                    formData.append("folder", signature.folder);
                    formData.append("signature", signature.signature);

                    const cloudinaryResponse = await fetch(
                        `https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`,
                        {
                            method: "POST",
                            body: formData,
                        },
                    );

                    const cloudinaryResult = await cloudinaryResponse
                        .json()
                        .catch(() => null);

                    if (!cloudinaryResponse.ok) {
                        throw new Error(
                            cloudinaryResult?.error?.message ||
                            "Cloudinary rejected the image upload.",
                        );
                    }

                    const uploadedAsset =
                        cloudinaryResult as CloudinaryUploadResult;

                    if (
                        !uploadedAsset.public_id ||
                        !uploadedAsset.secure_url
                    ) {
                        throw new Error(
                            "Cloudinary did not return a valid image reference.",
                        );
                    }

                    // 3. Register the verified Cloudinary asset in our database.
                    const imageResponse = await fetch(
                        `/api/admin/products/${productId}/images`,
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                            },
                            body: JSON.stringify({
                                publicId: uploadedAsset.public_id,
                                ...(selectedVariantId && {
                                    variantId: selectedVariantId,
                                }),
                                altText: `${product.name} - ${file.name.replace(/\.[^/.]+$/, "")}`,
                                sortOrder: nextSortOrder,
                                isPrimary: targetImages.length === 0 && uploadedCount === 0,
                            }),
                        },
                    );

                    const imageResult = await imageResponse
                        .json()
                        .catch(() => null);

                    if (!imageResponse.ok) {
                        throw new Error(
                            imageResult?.message ||
                            "The image uploaded but could not be registered.",
                        );
                    }

                    uploadedCount += 1;
                    nextSortOrder += 1;
                } catch (error) {
                    errors.push(
                        `${file.name}: ${error instanceof Error
                            ? error.message
                            : "Upload failed."
                        }`,
                    );
                }
            }

            if (uploadedCount > 0) {
                await loadProduct();
            }

            if (errors.length > 0) {
                setUploadError(errors.join("\n"));
            }
        } finally {
            setUploading(false);
            setUploadProgress("");

            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    }

    async function updateImage(
        image: ImageEntry,
        changes: {
            altText?: string;
            sortOrder?: number;
            isPrimary?: boolean;
        },
    ) {
        setBusyImageId(image.id);
        setActionError("");

        try {
            const response = await fetch(
                `/api/admin/products/${productId}/images/${image.id}`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(changes),
                },
            );

            const result = await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(
                    result?.message || "Unable to update this image.",
                );
            }

            await loadProduct();
        } catch (error) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong while updating the image.",
            );
        } finally {
            setBusyImageId(null);
        }
    }

    async function deleteImage(image: ImageEntry) {
        const confirmed = window.confirm(
            "Delete this image? This action cannot be undone.",
        );

        if (!confirmed) return;

        setBusyImageId(image.id);
        setActionError("");

        try {
            const response = await fetch(
                `/api/admin/products/${productId}/images/${image.id}`,
                {
                    method: "DELETE",
                },
            );

            const result = await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(
                    result?.message || "Unable to delete this image.",
                );
            }

            await loadProduct();
        } catch (error) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong while deleting the image.",
            );
        } finally {
            setBusyImageId(null);
        }
    }

    function changeImageOrder(image: ImageEntry, direction: -1 | 1) {
        const currentIndex = selectedImages.findIndex(
            (item) => item.id === image.id,
        );

        const targetImage = selectedImages[currentIndex + direction];

        if (!targetImage) return;

        // Swap the two sort-order values.
        void (async () => {
            setBusyImageId(image.id);
            setActionError("");

            try {
                const updates = [
                    {
                        id: image.id,
                        sortOrder: targetImage.sortOrder,
                    },
                    {
                        id: targetImage.id,
                        sortOrder: image.sortOrder,
                    },
                ];

                for (const update of updates) {
                    const response = await fetch(
                        `/api/admin/products/${productId}/images/${update.id}`,
                        {
                            method: "PATCH",
                            headers: {
                                "Content-Type": "application/json",
                            },
                            body: JSON.stringify({
                                sortOrder: update.sortOrder,
                            }),
                        },
                    );

                    const result = await response.json().catch(() => null);

                    if (!response.ok) {
                        throw new Error(
                            result?.message || "Unable to reorder images.",
                        );
                    }
                }

                await loadProduct();
            } catch (error) {
                setActionError(
                    error instanceof Error
                        ? error.message
                        : "Unable to reorder images.",
                );

                await loadProduct();
            } finally {
                setBusyImageId(null);
            }
        })();
    }

    if (loading) {
        return (
            <div className="flex min-h-80 items-center justify-center">
                <LoaderCircle className="size-7 animate-spin text-[#747B54]" />
            </div>
        );
    }

    if (!product) {
        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
                    <AlertCircle size={17} />
                    Unable to open image studio
                </div>

                <p className="mt-2 text-sm text-red-600">
                    {pageError || "The requested product could not be loaded."}
                </p>

                <Link
                    href="/admin/products"
                    className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-red-700 underline underline-offset-4"
                >
                    <ArrowLeft size={15} />
                    Back to products
                </Link>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-360 space-y-8 pb-12">
            {/* Page heading */}
            <div className="space-y-4">
                <Link
                    href={`/admin/products/${product.id}`}
                    className="inline-flex items-center gap-2 text-sm text-neutral-500 transition-colors hover:text-[#454C32]"
                >
                    <ArrowLeft size={16} />
                    Back to product details
                </Link>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#74785E]">
                            Product management / Imagery
                        </p>

                        <h1 className="text-3xl font-semibold tracking-tight text-[#282B22] sm:text-4xl">
                            Product image studio
                        </h1>

                        <p className="mt-2 text-sm leading-6 text-neutral-500">
                            Organise the images that introduce{" "}
                            <span className="font-medium text-[#454C32]">
                                {product.name}
                            </span>{" "}
                            to your customers.
                        </p>
                    </div>

                    <Link
                        href={`/admin/products/${product.id}`}
                        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
                    >
                        View product details
                    </Link>
                </div>
            </div>

            {/* Upload section */}
            <section className="rounded-2xl border border-[#E5E5D9] bg-[#F8F8F3] p-5 sm:p-7">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#747B54]">
                            Image library
                        </p>

                        <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#282B22]">
                            Add product photography
                        </h2>

                        <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-500">
                            Upload clear, high-quality product images.
                            You can organise the gallery and choose its
                            primary image after uploading.
                        </p>
                    </div>

                    <div className="w-full lg:max-w-xs">
                        <label
                            htmlFor="image-variant"
                            className="mb-2 block text-xs font-medium text-neutral-600"
                        >
                            Add images to
                        </label>

                        <select
                            id="image-variant"
                            value={selectedVariantId}
                            onChange={(event) =>
                                setSelectedVariantId(event.target.value)
                            }
                            disabled={uploading}
                            className="h-11 w-full rounded-xl border border-[#DDDED2] bg-white px-3 text-sm text-[#292C23] outline-none transition focus:border-[#858B69] disabled:opacity-60"
                        >
                            <option value="">General product gallery</option>

                            {product.variants.map((variant) => (
                                <option key={variant.id} value={variant.id}>
                                    {variant.color.name} / {variant.size.name} (
                                    {variant.sku})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(event) => uploadFiles(event.target.files)}
                />

                <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="mt-6 flex min-h-40 w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#BFC2AC] bg-white px-5 py-7 text-center transition hover:border-[#858B69] hover:bg-[#FCFCF9] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {uploading ? (
                        <LoaderCircle className="size-8 animate-spin text-[#747B54]" />
                    ) : (
                        <UploadCloud className="size-8 text-[#747B54]" />
                    )}

                    <span className="mt-3 text-sm font-semibold text-[#454C32]">
                        {uploading ? "Uploading images..." : "Choose images to upload"}
                    </span>

                    <span className="mt-1 text-xs text-neutral-400">
                        JPG, PNG or WebP · Maximum 10 MB per image · Multiple files supported
                    </span>
                </button>

                {uploadProgress && (
                    <p className="mt-4 flex items-center gap-2 text-xs font-medium text-[#555B42]">
                        <LoaderCircle className="size-3.5 animate-spin" />
                        {uploadProgress}
                    </p>
                )}

                {uploadError && (
                    <div
                        role="alert"
                        className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        <AlertCircle className="mt-0.5 size-4 shrink-0" />
                        <p className="whitespace-pre-line">{uploadError}</p>
                    </div>
                )}
            </section>

            {/* Gallery heading and filters */}
            <section className="space-y-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#747B54]">
                            Visual catalogue
                        </p>

                        <h2 className="mt-1 text-xl font-semibold text-[#282B22]">
                            Uploaded images
                        </h2>

                        <p className="mt-1 text-sm text-neutral-500">
                            {selectedImages.length} image
                            {selectedImages.length === 1 ? "" : "s"} in this gallery
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => loadProduct()}
                        className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-600 transition hover:bg-neutral-50 sm:self-auto"
                    >
                        <RefreshCw size={14} />
                        Refresh images
                    </button>
                </div>

                {actionError && (
                    <div
                        role="alert"
                        className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                    >
                        <AlertCircle className="mt-0.5 size-4 shrink-0" />
                        <p>{actionError}</p>
                    </div>
                )}

                {pageError && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {pageError}
                    </div>
                )}

                {selectedImages.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#D8D9CD] bg-[#FAFAF7] px-5 py-14 text-center">
                        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#ECEDE4]">
                            <ImagePlus className="size-5 text-[#747B54]" />
                        </div>

                        <h3 className="mt-4 text-sm font-semibold text-[#292C23]">
                            No images in this gallery yet
                        </h3>

                        <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-neutral-500">
                            Upload product photography using the section above.
                            Your first image will automatically become the primary image.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {selectedImages.map((image, index) => {
                            const isBusy = busyImageId === image.id;

                            return (
                                <article
                                    key={image.id}
                                    className="overflow-hidden rounded-2xl border border-[#E8E7DE] bg-white"
                                >
                                    <div className="group relative aspect-4/3 overflow-hidden bg-[#F2F2EC]">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={image.url}
                                            alt={image.altText || product.name}
                                            className="size-full object-cover transition duration-500 group-hover:scale-[1.03]"
                                        />

                                        {image.isPrimary && (
                                            <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#454C32] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                                                <Star size={11} fill="currentColor" />
                                                Primary
                                            </span>
                                        )}

                                        {isBusy && (
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                                                <LoaderCircle className="size-7 animate-spin text-white" />
                                            </div>
                                        )}
                                    </div>

                                    <div className="space-y-4 p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-[#292C23]">
                                                    Image {index + 1}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-400">
                                                    {image.variantLabel}
                                                </p>
                                            </div>

                                            {image.isPrimary ? (
                                                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#68714D]">
                                                    <Check size={13} />
                                                    Selected
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    disabled={isBusy}
                                                    onClick={() =>
                                                        updateImage(image, {
                                                            isPrimary: true,
                                                        })
                                                    }
                                                    className="shrink-0 text-xs font-medium text-[#68714D] underline underline-offset-4 transition hover:text-[#454C32] disabled:opacity-50"
                                                >
                                                    Make primary
                                                </button>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor={`alt-${image.id}`}
                                                className="mb-1.5 block text-[11px] font-medium text-neutral-500"
                                            >
                                                Image alt text
                                            </label>

                                            <div className="flex gap-2">
                                                <input
                                                    id={`alt-${image.id}`}
                                                    type="text"
                                                    value={
                                                        editingAltText[image.id] ??
                                                        image.altText ??
                                                        ""
                                                    }
                                                    onChange={(event) =>
                                                        setEditingAltText(
                                                            (current) => ({
                                                                ...current,
                                                                [image.id]:
                                                                    event.target.value,
                                                            }),
                                                        )
                                                    }
                                                    maxLength={250}
                                                    className="h-10 min-w-0 flex-1 rounded-lg border border-neutral-200 px-3 text-xs text-[#292C23] outline-none focus:border-[#858B69]"
                                                    placeholder="Describe this image"
                                                />

                                                <button
                                                    type="button"
                                                    disabled={
                                                        isBusy ||
                                                        (editingAltText[image.id] ??
                                                            image.altText ??
                                                            "") ===
                                                        (image.altText ?? "")
                                                    }
                                                    onClick={() =>
                                                        updateImage(image, {
                                                            altText:
                                                                editingAltText[
                                                                image.id
                                                                ] ?? "",
                                                        })
                                                    }
                                                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#F0F1E9] text-[#454C32] transition hover:bg-[#E6E8DC] disabled:cursor-not-allowed disabled:opacity-40"
                                                    aria-label="Save alt text"
                                                    title="Save alt text"
                                                >
                                                    <Check size={16} />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between border-t border-neutral-100 pt-3">
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    disabled={isBusy || index === 0}
                                                    onClick={() =>
                                                        changeImageOrder(image, -1)
                                                    }
                                                    className="inline-flex size-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-30"
                                                    aria-label="Move image up"
                                                    title="Move image up"
                                                >
                                                    <ArrowUp size={15} />
                                                </button>

                                                <button
                                                    type="button"
                                                    disabled={
                                                        isBusy ||
                                                        index ===
                                                        selectedImages.length - 1
                                                    }
                                                    onClick={() =>
                                                        changeImageOrder(image, 1)
                                                    }
                                                    className="inline-flex size-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-30"
                                                    aria-label="Move image down"
                                                    title="Move image down"
                                                >
                                                    <ArrowDown size={15} />
                                                </button>
                                            </div>

                                            <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => deleteImage(image)}
                                                className="inline-flex size-9 items-center justify-center rounded-lg border border-red-100 text-red-500 transition hover:bg-red-50 disabled:opacity-40"
                                                aria-label="Delete image"
                                                title="Delete image"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Footer navigation */}
            <div className="flex flex-col gap-4 border-t border-neutral-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="text-sm font-semibold text-[#292C23]">
                        Image setup
                    </p>
                    <p className="mt-1 text-xs leading-5 text-neutral-500">
                        You can return to this image studio whenever you need to
                        update the product gallery.
                    </p>
                </div>

                <Link
                    href={`/admin/products/${product.id}`}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#454C32] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#353B28]"
                >
                    Continue to product details
                    <ArrowLeft className="size-4 rotate-180" />
                </Link>
            </div>
        </div>
    );
}