import { ProductDetail } from "@/app/components/admin/products/product-detail";

type AdminProductPageProps = {
    params: Promise<{
        productId: string;
    }>;
};

export default async function AdminProductPage({
    params,
}: AdminProductPageProps) {
    const { productId } = await params;

    return <ProductDetail productId={productId} />;
}