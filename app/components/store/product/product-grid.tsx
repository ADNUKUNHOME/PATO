
import ProductCard from "@/app/components/store/product/product-card";
import type { getStoreProducts } from "@/lib/store/products";

type StoreProduct = Awaited<
    ReturnType<typeof getStoreProducts>
>["items"][number];

type ProductGridProps = {
    products: StoreProduct[];
};

export default function ProductGrid({
    products,
}: ProductGridProps) {
    if (products.length === 0) {
        return (
            <div className="flex min-h-72 flex-col items-center justify-center border-y border-pato-forest/10 px-6 py-16 text-center">
                <span className="mb-5 font-editorial text-5xl italic text-pato-forest/20">
                    Nothing here.
                </span>

                <h2 className="font-editorial text-2xl text-pato-forest">
                    No pieces found
                </h2>

                <p className="mt-3 max-w-sm text-xs leading-6 text-[#77745F]">
                    There are no products to display right now.
                    Please check back soon.
                </p>
            </div>
        );
    }

    return (
        <ul
            aria-label="Product catalogue"
            className="grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 sm:gap-y-14 lg:grid-cols-3 xl:grid-cols-4"
        >
            {products.map((product) => (
                <li key={product.id} className="min-w-0">
                    <ProductCard product={product} />
                </li>
            ))}
        </ul>
    );
}
