
import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import ProductDetail from "./product-detail";
import { getStoreProductBySlug } from "@/lib/store/products";

type PageProps = {
    params: Promise<{ slug: string }>;
};

async function getProduct(slug: string) {
    return getStoreProductBySlug(slug);
}

export async function generateMetadata({
    params,
}: PageProps): Promise<Metadata> {
    const { slug } = await params;
    const product = await getProduct(slug);

    if (!product) {
        return {
            title: "Product Not Found | PATO",
        };
    }

    return {
        title: product.seoTitle || `${product.name} | PATO`,
        description:
            product.seoDescription ||
            product.shortDescription ||
            `Discover ${product.name} at PATO.`,
        openGraph: {
            title: product.seoTitle || `${product.name} | PATO`,
            description:
                product.seoDescription ||
                product.shortDescription ||
                `Discover ${product.name} at PATO.`,
            images: product.images[0]?.url
                ? [{ url: product.images[0].url }]
                : [],
        },
    };
}

function ProductDetailFallback() {
    return (
        <div className="mx-auto grid min-h-[70vh] max-w-[1600px] animate-pulse grid-cols-1 gap-10 px-4 py-10 lg:grid-cols-2 lg:px-10">
            <div className="aspect-[4/5] bg-[#e9e6dc]" />
            <div className="space-y-6 py-8">
                <div className="h-3 w-24 bg-[#e2dfd5]" />
                <div className="h-12 w-3/4 bg-[#e2dfd5]" />
                <div className="h-5 w-32 bg-[#e2dfd5]" />
                <div className="h-px w-full bg-[#e2dfd5]" />
                <div className="h-10 w-full bg-[#e2dfd5]" />
                <div className="h-14 w-full bg-[#e2dfd5]" />
            </div>
        </div>
    );
}


async function ProductPageContent({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;

    const product = await getProduct(slug);

    if (!product) {
        notFound();
    }

    return <ProductDetail product={product} />;
}

export default function ProductPage({ params }: PageProps) {
    return (
        <Suspense fallback={<ProductDetailFallback />}>
            <ProductPageContent params={params} />
        </Suspense>
    );
}
