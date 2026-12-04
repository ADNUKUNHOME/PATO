import { Suspense } from "react";
import { LoaderCircle } from "lucide-react";
import { ProductEdit } from "@/app/components/admin/products/edit/product-edit";


type PageProps = {
    params: Promise<{
        productId: string;
    }>;
};

async function ProductEditContent({ params }: PageProps) {
    const { productId } = await params;

    return <ProductEdit productId={productId} />;
}

export default function AdminProductEditPage({ params }: PageProps) {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-[50vh] items-center justify-center">
                    <LoaderCircle className="size-5 animate-spin text-muted-foreground" />
                </div>
            }
        >
            <ProductEditContent params={params} />
        </Suspense>
    );
}