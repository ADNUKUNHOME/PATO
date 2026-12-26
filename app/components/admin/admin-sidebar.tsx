
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

import type { UserRole } from "@/lib/auth/guards";
import { authClient } from "@/lib/auth-client";

import { Button } from "@/components/ui/button";
import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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
    const router = useRouter();

    const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");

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

    function openLogoutDialog() {
        setLogoutError("");
        setLogoutDialogOpen(true);
    }

    async function handleLogout() {
        if (isLoggingOut) return;

        setIsLoggingOut(true);
        setLogoutError("");

        try {
            const result = await authClient.signOut();

            if (result.error) {
                throw new Error(
                    result.error.message || "Unable to sign out. Please try again."
                );
            }

            setLogoutDialogOpen(false);
            router.replace("/");
            router.refresh();
        } catch (error) {
            console.error("Logout failed:", error);

            setLogoutError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong. Please try again."
            );

            setIsLoggingOut(false);
        }
    }

    return (
        <>
            <aside className="flex w-full shrink-0 flex-col border-b border-white/10 bg-[#20251D] text-[#EAE7DC] lg:min-h-screen lg:w-64 lg:border-r lg:border-b-0">
                {/* Brand */}
                <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-6">
                    <span className="text-xl font-semibold tracking-[0.18em]">
                        PATO
                    </span>

                    <span className="border-l border-white/20 pl-3 text-[10px] tracking-[0.2em] text-[#B7B5A9]">
                        CONTROL
                    </span>
                </div>

                {/* Navigation */}
                <nav className="flex gap-6 overflow-x-auto px-4 py-5 lg:flex-1 lg:flex-col lg:gap-8 lg:overflow-visible">
                    {sections.map((section) => (
                        <div key={section} className="shrink-0">
                            <p className="mb-3 hidden px-3 text-[10px] font-medium tracking-[0.2em] text-[#858A7D] lg:block">
                                {section}
                            </p>

                            <div className="flex gap-1 lg:flex-col">
                                {items
                                    .filter(
                                        (item) => item.section === section
                                    )
                                    .map((item) => {
                                        const isActive =
                                            item.href === activeHref;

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

                {/* Bottom Section */}
                <div className="mt-auto border-t border-white/10 px-4 py-4 lg:px-6 lg:py-5">
                    <div className="mb-4 hidden lg:block">
                        <p className="text-[10px] tracking-[0.18em] text-[#858A7D]">
                            PATO.COM
                        </p>

                        <p className="mt-1 text-xs text-[#B7B5A9]">
                            Administration
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openLogoutDialog}
                        className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm text-[#B7B5A9] transition-colors hover:bg-red-500/10 hover:text-red-300"
                    >
                        <LogOut size={17} strokeWidth={1.8} />
                        <span>Sign out</span>
                    </button>
                </div>
            </aside>

            {/* Logout Confirmation */}
            <AlertDialog
                open={logoutDialogOpen}
                onOpenChange={(open) => {
                    if (!isLoggingOut) {
                        setLogoutDialogOpen(open);

                        if (!open) {
                            setLogoutError("");
                        }
                    }
                }}
            >
                <AlertDialogContent className="sm:max-w-105">
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Sign out of PATO?
                        </AlertDialogTitle>

                        <AlertDialogDescription>
                            Are you sure you want to sign out of the
                            administration dashboard? You will need to log in
                            again to access it.
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    {logoutError && (
                        <p
                            role="alert"
                            className="rounded-md border border-red-500/20 bg-red-500/5 px-3 py-2 text-sm text-red-600"
                        >
                            {logoutError}
                        </p>
                    )}

                    <AlertDialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setLogoutDialogOpen(false)}
                            disabled={isLoggingOut}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleLogout}
                            disabled={isLoggingOut}
                        >
                            {isLoggingOut ? (
                                <>
                                    <span className="mr-2 size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                    Signing out...
                                </>
                            ) : (
                                <>
                                    <LogOut className="mr-2 size-4" />
                                    Sign out
                                </>
                            )}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}
