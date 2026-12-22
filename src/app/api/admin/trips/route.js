
import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request) {
    try {
        // 1. Authenticate admin and check permission
        const result = await authorizeAdmin(request, "trip.view");

        if (result.error) {
            return NextResponse.json(
                {
                    code: result.error,
                    message: "Access denied",
                },
                { status: result.status }
            );
        }

        // 2. Get pagination parameters
        const { searchParams } = new URL(request.url);

        const page = Math.max(1, Number(searchParams.get("page")) || 1);
        const limit = Math.min(
            100,
            Math.max(1, Number(searchParams.get("limit")) || 10)
        );

        const skip = (page - 1) * limit;

        // 3. Fetch trips and total count
        const [trips, totalTrips] = await prisma.$transaction([
            prisma.trip.findMany({
                skip,
                take: limit,
                include: {
                    customer: {
                        include: {
                            user: {
                                select: {
                                    name: true,
                                    email: true,
                                    phone: true,
                                },
                            },
                        },
                    },
                    driver: {
                        include: {
                            user: {
                                select: {
                                    name: true,
                                    phone: true,
                                },
                            },
                        },
                    },
                    vehicle: true,
                    payments: true,
                },
                orderBy: {
                    createdAt: "desc",
                },
            }),

            prisma.trip.count(),
        ]);

        // 4. Return paginated response
        return NextResponse.json(
            {
                code: "TRIPS_FETCHED",
                data: trips,
                pagination: {
                    currentPage: page,
                    limit,
                    totalTrips,
                    totalPages: Math.ceil(totalTrips / limit),
                },
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Admin fetch trips error:", error);

        return NextResponse.json(
            {
                code: "INTERNAL_SERVER_ERROR",
                message: "Something went wrong",
            },
            { status: 500 }
        );
    }
}
