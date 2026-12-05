
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

export async function redirectAuthenticatedUser() {
    const session = await auth.api.getSession({
        headers: await headers(),
    });

    if (!session) {
        return;
    }

    const role = session.user.role;

    if (role === "admin" || role === "super_admin") {
        redirect("/admin");
    }

    redirect("/");
}
