
import { authorizeAdmin } from "@/lib/auth";
import { assignTrip } from "@/modules/admin/trips/trip.service";

export async function POST(request, { params }) {
    try {
        // 1. Authenticate Admin and check permission
        const auth = await authorizeAdmin(request, "trip.assign");

        if (auth.error) {
            return Response.json(
                { code: auth.error },
                { status: auth.status }
            );
        }

        // 2. Get trip ID
        const { id } = await params;

        // 3. Parse request body
        let body;

        try {
            body = await request.json();
        } catch {
            return Response.json(
                { code: "INVALID_JSON", message: "Invalid request body" },
                { status: 400 }
            );
        }

        const { driverId, vehicleId } = body ?? {};

        if (!driverId || !vehicleId) {
            return Response.json(
                {
                    code: "MISSING_FIELDS",
                    message: "Driver ID and vehicle ID are required",
                },
                { status: 400 }
            );
        }

        // 4. Assign trip
        const trip = await assignTrip(
            id,
            driverId,
            vehicleId,
            auth.admin.adminId
        );

        return Response.json({
            code: "TRIP_ASSIGNED",
            message: "Trip assigned successfully",
            data: trip,
        });
    } catch (error) {
        console.error("Assign trip error:", error);

        const errorStatuses = {
            TRIP_NOT_FOUND: 404,
            DRIVER_NOT_FOUND: 404,
            VEHICLE_NOT_FOUND: 404,
            TRIP_NOT_ASSIGNABLE: 409,
            DRIVER_INACTIVE: 409,
            DRIVER_UNAVAILABLE: 409,
            VEHICLE_UNAVAILABLE: 409,
            LICENSE_NOT_VERIFIED: 409,
            LICENSE_INVALID: 409,
            P2034: 409,
        };

        return Response.json(
            {
                code: error.code || "INTERNAL_SERVER_ERROR",
                message:
                    error.code === "P2034"
                        ? "Assignment conflict. Please retry."
                        : errorStatuses[error.code]
                            ? error.message
                            : "Something went wrong",
            },
            { status: errorStatuses[error.code] || 500 }
        );
    }
}
