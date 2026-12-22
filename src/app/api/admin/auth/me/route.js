import { getAuthenticatedAdmin } from "@/lib/auth";
import { getAdminPermissionKeys } from "@/lib/permissions";

export async function GET(request) {
    try {
        // 1. Authenticate admin
        const admin = await getAuthenticatedAdmin(request);

        if (!admin) {
            return Response.json(
                {
                    code: "UNAUTHORIZED",
                    message: "Authentication required",
                },
                { status: 401 }
            );
        }

        // 2. Fetch admin permissions
        const permissions = await getAdminPermissionKeys(admin.adminId);

        // 3. Return admin details and permissions
        return Response.json({
            code: "AUTHENTICATED",
            data: {
                adminId: admin.adminId,
                permissions,
            },
        });
    } catch (error) {
        console.error("Admin profile error:", error);

        return Response.json(
            {
                code: "INTERNAL_SERVER_ERROR",
                message: "Something went wrong",
            },
            { status: 500 }
        );
    }
}