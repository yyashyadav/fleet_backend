import { authorizeAdmin } from "@/lib/auth";
import { reassignTrip } from "@/modules/admin/trips/trip.service";

export async function POST(request, { params }) {
    try {
        // 1. Authenticate admin and check permission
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
                {
                    code: "INVALID_JSON",
                    message: "Invalid request body",
                },
                { status: 400 }
            );
        }

        const { driverId, vehicleId, reason } = body ?? {};

        // 4. Validate resources
        if (!driverId && !vehicleId) {
            return Response.json(
                {
                    code: "MISSING_RESOURCES",
                    message: "Provide a driver ID or vehicle ID",
                },
                { status: 400 }
            );
        }

        // 5. Validate reason
        if (typeof reason !== "string" || !reason.trim()) {
            return Response.json(
                {
                    code: "REASON_REQUIRED",
                    message: "Reassignment reason is required",
                },
                { status: 400 }
            );
        }

        // 6. Reassign trip
        const trip = await reassignTrip(
            id,
            driverId,
            vehicleId,
            auth.admin.adminId,
            reason
        );

        return Response.json({
            code: "TRIP_REASSIGNED",
            message: "Trip reassigned successfully",
            data: trip,
        });

    } catch (error) {
        console.error("Reassign trip error:", error);

        const errorStatuses = {
            TRIP_NOT_FOUND: 404,
            DRIVER_NOT_FOUND: 404,
            VEHICLE_NOT_FOUND: 404,

            MISSING_RESOURCES: 400,
            REASON_REQUIRED: 400,
            SAME_DRIVER: 400,
            SAME_VEHICLE: 400,

            TRIP_NOT_REASSIGNABLE: 409,
            DRIVER_INACTIVE: 409,
            DRIVER_UNAVAILABLE: 409,
            VEHICLE_UNAVAILABLE: 409,
            LICENSE_NOT_VERIFIED: 409,
            LICENSE_INVALID: 409,
            INVALID_ASSIGNMENT_STATE: 409,

            P2034: 409,
        };

        return Response.json(
            {
                code: error.code || "INTERNAL_SERVER_ERROR",
                message:
                    error.code === "P2034"
                        ? "Reassignment conflict. Please retry."
                        : errorStatuses[error.code]
                            ? error.message
                            : "Something went wrong",
            },
            {
                status: errorStatuses[error.code] || 500,
            }
        );
    }
}