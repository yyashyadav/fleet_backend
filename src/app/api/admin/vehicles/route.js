
import { authorizeAdmin } from "@/lib/auth";
import { createVehicle,getVehicles } from "@/modules/admin/vehicles/vehicle.service";

export async function POST(request) {
    try {
        // 1. Authenticate Admin and check permission
        const auth = await authorizeAdmin(request, "vehicle.create");

        if (auth.error) {
            return Response.json(
                { code: auth.error },
                { status: auth.status }
            );
        }

        // 2. Parse request body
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

        // 3. Create vehicle
        const vehicle = await createVehicle(body);

        return Response.json(
            {
                code: "VEHICLE_CREATED",
                message: "Vehicle created successfully",
                data: vehicle,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Create vehicle error:", error);

        const errorStatuses = {
            MISSING_FIELDS: 400,
            INVALID_CAPACITY: 400,
            VEHICLE_ALREADY_EXISTS: 409,
        };

        return Response.json(
            {
                code: error.code || "INTERNAL_SERVER_ERROR",
                message: errorStatuses[error.code]
                    ? error.message
                    : "Something went wrong",
            },
            {
                status: errorStatuses[error.code] || 500,
            }
        );
    }
}


export async function GET(request) {
    try {
        // 1. Authenticate Admin and check permission
        const auth = await authorizeAdmin(request, "vehicle.view");

        if (auth.error) {
            return Response.json(
                { code: auth.error },
                { status: auth.status }
            );
        }

        // 2. Read pagination parameters
        const { searchParams } = new URL(request.url);

        const page = Math.max(
            1,
            Number(searchParams.get("page")) || 1
        );

        const limit = Math.min(
            100,
            Math.max(
                1,
                Number(searchParams.get("limit")) || 10
            )
        );

        // 3. Fetch vehicles
        const result = await getVehicles(page, limit);

        return Response.json({
            code: "VEHICLES_FETCHED",
            data: result.vehicles,
            pagination: result.pagination,
        });
    } catch (error) {
        console.error("Get vehicles error:", error);

        return Response.json(
            {
                code: "INTERNAL_SERVER_ERROR",
                message: "Something went wrong",
            },
            { status: 500 }
        );
    }
}

