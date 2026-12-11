
import Footer from "@/app/components/common/footer";
import StoreHeader from "@/app/components/store/header/store-header";

export default function StoreLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <div className="flex min-h-dvh flex-col">
            <StoreHeader />

            <main className="flex-1">
                {children}
            </main>

            <Footer />
        </div>
    );
}
