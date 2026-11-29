
import Footer from "@/app/components/common/footer";

export default function StoreLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <div className="flex min-h-dvh flex-col">
            <main className="flex-1">
                {children}
            </main>

            <Footer />
        </div>
    );
}
