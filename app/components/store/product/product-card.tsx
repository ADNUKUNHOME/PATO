
import Image from "next/image";
import Link from "next/link";

import type { getStoreProducts } from "@/lib/store/products";

type StoreProduct = Awaited<
    ReturnType<typeof getStoreProducts>
>["items"][number];

type ProductCardProps = {
    product: StoreProduct;
};

const priceFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
});

export default function ProductCard({
    product,
}: ProductCardProps) {
    const price = priceFormatter.format(
        Number(product.pricing.amount)
    );

    const visibleSizes = product.sizes.slice(0, 4);
    const remainingSizes =
        product.sizes.length - visibleSizes.length;

    const visibleColors = product.colors.slice(0, 5);

    return (
        <article className="group min-w-0">
            <Link
                href={`/products/${product.slug}`}
                aria-label={`View ${product.name}`}
                className="block"
            >
                {/* Product image */}
                <div className="relative aspect-4/5 overflow-hidden bg-[#E9E5D8]">
                    {product.image ? (
                        <Image
                            src={product.image.url}
                            alt={
                                product.image.altText ??
                                product.name
                            }
                            fill
                            sizes="
                                (max-width: 640px) 50vw,
                                (max-width: 1024px) 33vw,
                                25vw
                            "
                            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center">
                            <span className="font-editorial text-4xl italic text-pato-forest/30">
                                PATO.
                            </span>
                        </div>
                    )}

                    {/* Availability */}
                    {!product.availability.inStock && (
                        <span className="absolute left-3 top-3 bg-pato-forest px-3 py-2 text-[9px] font-bold tracking-[0.16em] text-pato-ivory">
                            SOLD OUT
                        </span>
                    )}

                    {/* Product number */}
                    <span className="absolute bottom-3 right-3 text-[9px] font-medium tracking-[0.12em] text-white drop-shadow-md">
                        PATO / {product.gender}
                    </span>
                </div>
            </Link>

            {/* Product information */}
            <div className="pt-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="mb-2 text-[9px] font-bold tracking-[0.16em] text-[#85816D]">
                            {product.category.name.toUpperCase()}
                        </p>

                        <Link
                            href={`/products/${product.slug}`}
                            className="inline-block font-editorial text-xl leading-tight text-pato-forest transition-colors hover:text-[#68734B] sm:text-2xl"
                        >
                            {product.name}
                        </Link>
                    </div>

                    <div className="shrink-0 pt-5 text-right">
                        <p className="text-xs font-semibold tracking-tight text-pato-forest">
                            {product.pricing.type === "FROM"
                                ? `From ${price}`
                                : price}
                        </p>

                        {product.pricing.compareAtPrice && (
                            <p className="mt-1 text-[10px] text-[#898575] line-through">
                                {priceFormatter.format(
                                    Number(
                                        product.pricing.compareAtPrice
                                    )
                                )}
                            </p>
                        )}
                    </div>
                </div>

                {/* Sizes */}
                {visibleSizes.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1">
                        {visibleSizes.map((size) => (
                            <span
                                key={size.id}
                                className="text-[10px] tracking-wide text-[#77745F]"
                            >
                                {size.code}
                            </span>
                        ))}

                        {remainingSizes > 0 && (
                            <span className="text-[10px] text-[#999483]">
                                +{remainingSizes}
                            </span>
                        )}
                    </div>
                )}

                {/* Colours and availability */}
                <div className="mt-3 flex min-h-5 items-center justify-between gap-3">
                    <div
                        className="flex items-center gap-1.5"
                        aria-label={`${product.colors.length} available colours`}
                    >
                        {visibleColors.map((color) => (
                            <span
                                key={color.id}
                                title={color.name}
                                aria-label={color.name}
                                className="size-3.5 rounded-full border border-pato-forest/15"
                                style={{
                                    backgroundColor:
                                        color.hexCode ?? "#DBD3AD",
                                }}
                            />
                        ))}

                        {product.colors.length > 5 && (
                            <span className="ml-1 text-[9px] text-[#77745F]">
                                +{product.colors.length - 5}
                            </span>
                        )}
                    </div>

                    <span
                        className={`text-[9px] font-bold tracking-[0.12em] ${product.availability.inStock
                            ? "text-[#68734B]"
                            : "text-[#999483]"
                            }`}
                    >
                        {product.availability.inStock
                            ? "AVAILABLE"
                            : "UNAVAILABLE"}
                    </span>
                </div>
            </div>
        </article>
    );
}
