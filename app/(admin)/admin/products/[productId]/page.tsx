import { ProductDetail } from "@/app/components/admin/products/product-detail";
import { Suspense } from "react";

interface AdminProductPageProps {
    params: Promise<{
        productId: string;
    }>;
}

async function ProductDetailContent({
    params,
}: AdminProductPageProps) {
    const { productId } = await params;

    return <ProductDetail productId={productId} />;
}

export default function AdminProductPage({
    params,
}: AdminProductPageProps) {
    return (
        <Suspense fallback={<div className="p-6">Loading product...</div>}>
            <ProductDetailContent params={params} />
        </Suspense>
    );
}