
import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

import {
    ac,
    customer,
    admin,
    superAdmin,
} from "@/lib/auth/permissions";

export const authClient = createAuthClient({
    plugins: [
        adminClient({
            ac,
            roles: {
                customer,
                admin,
                super_admin: superAdmin,
            },
        }),
    ],
});
