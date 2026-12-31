
import { NextResponse } from "next/server";
import { authorizeAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(request, { params }) {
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

        // 2. Get trip ID
        const { id } = await params;

        // 3. Fetch trip with related information
        const trip = await prisma.trip.findUnique({
            where: { id },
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
        });

        // 4. Check whether trip exists
        if (!trip) {
            return NextResponse.json(
                {
                    code: "TRIP_NOT_FOUND",
                    message: "Trip not found",
                },
                { status: 404 }
            );
        }

        // 5. Return trip details
        return NextResponse.json(
            {
                code: "TRIP_FETCHED",
                data: trip,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Admin get trip error:", error);

        return NextResponse.json(
            {
                code: "INTERNAL_SERVER_ERROR",
                message: "Something went wrong",
            },
            { status: 500 }
        );
    }
}
