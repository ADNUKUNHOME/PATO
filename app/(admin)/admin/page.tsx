
import Link from "next/link";

import { prisma } from "@/lib/prisma";

export default async function AdminDashboardPage() {
    const [
        totalProducts,
        publishedProducts,
        draftProducts,
        totalCategories,
        totalCustomers,
    ] = await Promise.all([
        prisma.product.count(),
        prisma.product.count({
            where: { status: "ACTIVE" },
        }),
        prisma.product.count({
            where: { status: "DRAFT" },
        }),
        prisma.category.count(),
        prisma.user.count({
            where: { role: "customer" },
        }),
    ]);

    const metrics = [
        {
            label: "Total products",
            value: totalProducts,
            description: "Products in your catalog",
        },
        {
            label: "Published",
            value: publishedProducts,
            description: "Available on the storefront",
        },
        {
            label: "Draft products",
            value: draftProducts,
            description: "Not yet published",
        },
        {
            label: "Categories",
            value: totalCategories,
            description: "Catalog organization",
        },
        {
            label: "Customers",
            value: totalCustomers,
            description: "Registered customer accounts",
        },
    ];

    return (
        <div className="space-y-9">
            <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                <div>
                    <p className="text-xs font-medium tracking-[0.2em] text-[#77796F]">
                        CONTROL CENTER
                    </p>

                    <h1 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl">
                        Overview<span className="text-[#8A8D7E]">.</span>
                    </h1>

                    <p className="mt-2 text-sm text-[#77796F]">
                        A snapshot of your PATO store.
                    </p>
                </div>

                <Link
                    href="/admin/products"
                    className="inline-flex w-fit items-center rounded-md bg-[#252B21] px-5 py-3 text-sm text-[#F5F3ED] transition-colors hover:bg-[#3A4233]"
                >
                    Manage products
                    <span className="ml-3">↗</span>
                </Link>
            </section>

            <section>
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-xs font-semibold tracking-[0.16em] text-[#77796F]">
                        STORE AT A GLANCE
                    </h2>

                    <span className="text-xs text-[#929387]">
                        Live database counts
                    </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {metrics.map((metric) => (
                        <article
                            key={metric.label}
                            className="rounded-lg border border-[#E5E2D9] bg-[#FBFAF6] p-5 sm:p-6"
                        >
                            <p className="text-sm text-[#77796F]">
                                {metric.label}
                            </p>

                            <p className="mt-5 text-4xl font-medium tracking-tight tabular-nums">
                                {metric.value.toLocaleString("en-IN")}
                            </p>

                            <p className="mt-2 text-xs text-[#929387]">
                                {metric.description}
                            </p>
                        </article>
                    ))}
                </div>
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
                <article className="rounded-lg border border-[#E5E2D9] bg-[#FBFAF6] p-6">
                    <p className="text-xs font-semibold tracking-[0.16em] text-[#77796F]">
                        CATALOG
                    </p>

                    <h2 className="mt-3 text-xl font-medium">
                        Product management
                    </h2>

                    <p className="mt-2 max-w-md text-sm leading-6 text-[#77796F]">
                        Create products, manage variants, organize images and
                        control product publishing.
                    </p>

                    <Link
                        href="/admin/products"
                        className="mt-6 inline-flex text-sm font-medium underline decoration-[#B5B5A8] underline-offset-4 hover:decoration-current"
                    >
                        Open products →
                    </Link>
                </article>

                <article className="rounded-lg border border-[#E5E2D9] bg-[#FBFAF6] p-6">
                    <p className="text-xs font-semibold tracking-[0.16em] text-[#77796F]">
                        CUSTOMER MANAGEMENT
                    </p>

                    <h2 className="mt-3 text-xl font-medium">
                        Customer accounts
                    </h2>

                    <p className="mt-2 max-w-md text-sm leading-6 text-[#77796F]">
                        Review customer accounts and manage access through
                        your existing protected user-management APIs.
                    </p>

                    <Link
                        href="/admin/users"
                        className="mt-6 inline-flex text-sm font-medium underline decoration-[#B5B5A8] underline-offset-4 hover:decoration-current"
                    >
                        Open customers →
                    </Link>
                </article>
            </section>
        </div>
    );
}
