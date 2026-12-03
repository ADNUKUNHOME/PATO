import { ProductImageManager } from "@/app/components/admin/products/images/product-image-manager";

type PageProps = {
    params: Promise<{
        productId: string;
    }>;
};

export default async function ProductImagesPage({ params }: PageProps) {
    const { productId } = await params;

    return <ProductImageManager productId={productId} />;
}