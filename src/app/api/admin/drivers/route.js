
import { authorizeAdmin } from "@/lib/auth";
import {
    createDriver,
    getDrivers,
} from "@/modules/admin/drivers/driver.service";

// GET /api/admin/drivers?page=1&limit=10
export async function GET(request) {
    try {
        // 1. Authenticate Admin and check permission
        const auth = await authorizeAdmin(request, "driver.view");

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

        // 3. Fetch drivers
        const result = await getDrivers(page, limit);

        return Response.json({
            code: "DRIVERS_FETCHED",
            data: result.drivers,
            pagination: result.pagination,
        });
    } catch (error) {
        console.error("Get drivers error:", error);

        return Response.json(
            {
                code: "INTERNAL_SERVER_ERROR",
                message: "Something went wrong",
            },
            { status: 500 }
        );
    }
}

// POST /api/admin/drivers
export async function POST(request) {
    try {
        // 1. Authenticate Admin and check permission
        const auth = await authorizeAdmin(request, "driver.create");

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
                { code: "INVALID_JSON", message: "Invalid request body" },
                { status: 400 }
            );
        }

        // 3. Validate required fields
        const { email, licenseNumber, licenseExpiry } = body;

        if (!email || !licenseNumber || !licenseExpiry) {
            return Response.json(
                {
                    code: "MISSING_FIELDS",
                    message: "Email, license number and license expiry are required",
                },
                { status: 400 }
            );
        }

        // 4. Create Driver
        const driver = await createDriver(body);

        return Response.json(
            {
                code: "DRIVER_CREATED",
                message: "Driver created successfully",
                data: driver,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Create driver error:", error);

        const errorStatuses = {
            MISSING_FIELDS: 400,
            INVALID_LICENSE_EXPIRY: 400,
            USER_DETAILS_CONFLICT: 409,
            DRIVER_ALREADY_EXISTS: 409,
            DUPLICATE_DRIVER_DETAILS: 409,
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
