import { redirectAuthenticatedUser } from "@/lib/auth/redirect-authenticated-user";

export default async function AuthRedirectGuard() {
    await redirectAuthenticatedUser();

    return null;
}