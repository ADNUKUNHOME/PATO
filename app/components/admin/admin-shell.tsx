
import Link from "next/link";

import type { UserRole } from "@/lib/auth/guards";
import { AdminSidebar } from "./admin-sidebar";

type AdminShellProps = {
    children: React.ReactNode;
    user: {
        name: string;
        email: string;
        role: UserRole;
    };
};

export function AdminShell({ children, user }: AdminShellProps) {
    return (
        <div className="min-h-screen bg-[#F5F3ED] text-[#252820] lg:flex">
            <AdminSidebar role={user.role} />

            <div className="min-w-0 flex-1">
                <header className="flex min-h-16 items-center justify-between border-b border-[#E5E2D9] bg-[#F9F8F4] px-5 sm:px-8">
                    <div>
                        <p className="text-xs text-[#77796F]">
                            PATO / Administration
                        </p>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="hidden text-right sm:block">
                            <p className="text-sm font-medium">
                                {user.name}
                            </p>
                            <p className="text-xs text-[#77796F]">
                                {user.email}
                            </p>
                        </div>

                        <span className="rounded-full border border-[#D9D8CC] px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider">
                            {user.role.replace("_", " ")}
                        </span>

                        <Link
                            href="/"
                            className="text-xs text-[#66695E] transition-colors hover:text-black"
                        >
                            Storefront ↗
                        </Link>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-[1600px] p-5 sm:p-8">
                    {children}
                </main>
            </div>
        </div>
    );
}
