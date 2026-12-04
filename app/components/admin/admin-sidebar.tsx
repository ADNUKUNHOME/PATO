
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { UserRole } from "@/lib/auth/guards";

type AdminSidebarProps = {
    role: UserRole;
};

const navigation = [
    {
        label: "Overview",
        href: "/admin",
        section: "WORKSPACE",
    },
    {
        label: "Products",
        href: "/admin/products",
        section: "CATALOG",
    },
    {
        label: "Inventory",
        href: "/admin/inventory",
        section: "CATALOG",
    },
    {
        label: "Movement History",
        href: "/admin/inventory/movements",
        section: "CATALOG",
    },
    {
        label: "Categories",
        href: "/admin/categories",
        section: "CATALOG",
    },
    {
        label: "Sizes & Colors",
        href: "/admin/catalog",
        section: "CATALOG",
    },
    {
        label: "Customers",
        href: "/admin/users",
        section: "MANAGEMENT",
    },
];

export function AdminSidebar({ role }: AdminSidebarProps) {
    const pathname = usePathname();

    const items = [
        ...navigation,
        ...(role === "super_admin"
            ? [
                {
                    label: "Administrators",
                    href: "/admin/administrators",
                    section: "MANAGEMENT",
                },
            ]
            : []),
    ];

    const sections = [...new Set(items.map((item) => item.section))];

    const activeHref = items
        .filter((item) =>
            item.href === "/admin"
                ? pathname === item.href
                : pathname === item.href ||
                pathname.startsWith(`${item.href}/`)
        )
        .sort((a, b) => b.href.length - a.href.length)[0]?.href;

    return (
        <aside className="w-full shrink-0 border-b border-white/10 bg-[#20251D] text-[#EAE7DC] lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
            <div className="flex h-16 items-center gap-3 border-b border-white/10 px-6">
                <span className="text-xl font-semibold tracking-[0.18em]">
                    PATO
                </span>

                <span className="border-l border-white/20 pl-3 text-[10px] tracking-[0.2em] text-[#B7B5A9]">
                    CONTROL
                </span>
            </div>

            <nav className="flex gap-6 overflow-x-auto px-4 py-5 lg:block lg:space-y-8 lg:overflow-visible">
                {sections.map((section) => (
                    <div key={section} className="shrink-0">
                        <p className="mb-3 hidden px-3 text-[10px] font-medium tracking-[0.2em] text-[#858A7D] lg:block">
                            {section}
                        </p>

                        <div className="flex gap-1 lg:flex-col">
                            {items
                                .filter((item) => item.section === section)
                                .map((item) => {
                                    const isActive = item.href === activeHref;

                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            aria-current={
                                                isActive ? "page" : undefined
                                            }
                                            className={`whitespace-nowrap rounded-md px-3 py-2.5 text-sm transition-colors ${isActive
                                                ? "bg-[#EAE7DC] font-medium text-[#20251D]"
                                                : "text-[#B7B5A9] hover:bg-white/10 hover:text-white"
                                                }`}
                                        >
                                            {item.label}
                                        </Link>
                                    );
                                })}
                        </div>
                    </div>
                ))}
            </nav>

            <div className="hidden border-t border-white/10 px-6 py-5 lg:block">
                <p className="text-[10px] tracking-[0.18em] text-[#858A7D]">
                    PATO.COM
                </p>
                <p className="mt-1 text-xs text-[#B7B5A9]">
                    Administration
                </p>
            </div>
        </aside>
    );
}
