import prisma from "@/lib/prisma";
import { getAuthenticatedDriver } from "@/lib/auth";

export async function GET(request) {
    try {
        const auth = await getAuthenticatedDriver(request);

        if (!auth) {
            return Response.json(
                {
                    success: false,
                    message: "Unauthorized",
                },
                { status: 401 }
            );
        }

        const driver = await prisma.driver.findUnique({
            where: { id: auth.driverId },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        status: true,
                    },
                },
            },
        });

        return Response.json(
            {
                success: true,
                data: {
                    driverId: driver.id,
                    userId: driver.user.id,
                    name: driver.user.name,
                    email: driver.user.email,
                    phone: driver.user.phone,
                    accountStatus: driver.user.status,
                    availabilityStatus: driver.availabilityStatus,
                    licenseNumber: driver.licenseNumber,
                    licenseExpiry: driver.licenseExpiry,
                    licenseVerified: driver.licenseVerified,
                },
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Get driver profile error:", error);

        return Response.json(
            {
                success: false,
                message: "Something went wrong",
            },
            { status: 500 }
        );
    }
}
