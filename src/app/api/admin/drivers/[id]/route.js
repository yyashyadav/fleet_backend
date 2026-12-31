
import { authorizeAdmin } from "@/lib/auth";
import { getDriverById } from "@/modules/admin/drivers/driver.service";

export async function GET(request, { params }) {
    try {
        // 1. Authenticate Admin and check permission
        const auth = await authorizeAdmin(request, "driver.view");

        if (auth.error) {
            return Response.json(
                { code: auth.error },
                { status: auth.status }
            );
        }

        // 2. Get driver ID
        const { id } = await params;

        // 3. Fetch driver details
        const driver = await getDriverById(id);

        return Response.json({
            code: "DRIVER_FETCHED",
            data: driver,
        });
    } catch (error) {
        console.error("Get driver error:", error);

        const status = error.code === "DRIVER_NOT_FOUND" ? 404 : 500;

        return Response.json(
            {
                code: error.code || "INTERNAL_SERVER_ERROR",
                message:
                    status === 404
                        ? error.message
                        : "Something went wrong",
            },
            { status }
        );
    }
}
