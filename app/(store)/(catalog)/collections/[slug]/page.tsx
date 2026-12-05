
import { notFound } from "next/navigation";

import ProductGrid from "@/app/components/store/product/product-grid";
import {
    getStoreProducts,
    type StoreGender,
} from "@/lib/store/products";

const collections: Record<
    string,
    {
        eyebrow: string;
        title: string;
        description: string;
        gender?: StoreGender;
    }
> = {
    all: {
        eyebrow: "THE COMPLETE EDIT",
        title: "All pieces.",
        description:
            "Explore the complete PATO collection. Everyday pieces, considered differently.",
    },

    men: {
        eyebrow: "PATO / MEN",
        title: "Made for every day.",
        description:
            "An everyday wardrobe built around comfort, character and simplicity.",
        gender: "MEN",
    },

    women: {
        eyebrow: "PATO / WOMEN",
        title: "A different perspective.",
        description:
            "Everyday essentials with a point of view. Discover the collection.",
        gender: "WOMEN",
    },

    "new-arrivals": {
        eyebrow: "JUST ARRIVED",
        title: "The latest pieces.",
        description:
            "Discover the latest additions to the PATO collection.",
    },
};

type CollectionPageProps = {
    params: Promise<{
        slug: string;
    }>;
};

export default async function CollectionPage({
    params,
}: CollectionPageProps) {
    const { slug } = await params;

    if (!Object.hasOwn(collections, slug)) {
        notFound();
    }

    const collection = collections[slug];

    const { items, pagination } = await getStoreProducts({
        page: 1,
        pageSize: 24,
        gender: collection.gender,
        sort: "NEWEST",
    });

    return (
        <section className="mx-auto w-full max-w-[1600px] px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:px-12">
            <div className="mb-12 border-b border-pato-forest/15 pb-8 sm:mb-16 sm:pb-12">
                <p className="mb-5 text-[10px] font-bold tracking-[0.22em] text-[#85816D]">
                    {collection.eyebrow}
                </p>

                <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
                    <h1 className="max-w-3xl font-editorial text-5xl leading-[0.95] tracking-tight text-pato-forest sm:text-6xl lg:text-7xl">
                        {collection.title}
                    </h1>

                    <p className="max-w-sm text-xs leading-6 text-[#77745F] sm:text-right">
                        {collection.description}
                    </p>
                </div>

                <div className="mt-8 flex items-center justify-between">
                    <p className="text-[10px] font-medium tracking-[0.12em] text-[#77745F]">
                        {pagination.total}{" "}
                        {pagination.total === 1 ? "PIECE" : "PIECES"}
                    </p>

                    <p className="text-[9px] tracking-[0.16em] text-[#85816D]">
                        NEWEST FIRST
                    </p>
                </div>
            </div>

            <ProductGrid products={items} />
        </section>
    );
}
