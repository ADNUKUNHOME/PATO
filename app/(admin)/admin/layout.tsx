
import { redirect } from "next/navigation";

import {
    AuthorizationError,
    requireAdmin,
} from "@/lib/auth/guards";
import { AdminShell } from "@/app/components/admin/admin-shell";

export const instant = false;


export default async function AdminLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    let currentUser;

    try {
        currentUser = await requireAdmin();
    } catch (error) {
        if (error instanceof AuthorizationError) {
            if (error.status === 401) {
                redirect("/sign-in");
            }

            redirect("/");
        }

        throw error;
    }

    return (
        <AdminShell
            user={{
                name: currentUser.name,
                email: currentUser.email,
                role: currentUser.role,
            }}
        >
            {children}
        </AdminShell>
    );
}
