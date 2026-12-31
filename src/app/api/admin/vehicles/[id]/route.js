
import { authorizeAdmin } from "@/lib/auth";
import { getVehicleById } from "@/modules/admin/vehicles/vehicle.service";

export async function GET(request, { params }) {
    try {
        // 1. Authenticate Admin and check permission
        const auth = await authorizeAdmin(request, "vehicle.view");

        if (auth.error) {
            return Response.json(
                { code: auth.error },
                { status: auth.status }
            );
        }

        // 2. Get vehicle ID
        const { id } = await params;

        // 3. Fetch vehicle details
        const vehicle = await getVehicleById(id);

        return Response.json({
            code: "VEHICLE_FETCHED",
            data: vehicle,
        });
    } catch (error) {
        console.error("Get vehicle error:", error);

        const status = error.code === "VEHICLE_NOT_FOUND" ? 404 : 500;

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
