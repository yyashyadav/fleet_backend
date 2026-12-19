import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { cancelTrip } from "@/modules/trips/trip.service";
/*
In Next.js 16, dynamic route params is asynchronous, so we use:
const { id } = await params;
*/

export async function POST(request, { params }) {
  try {
    
    const authUser = await getAuthenticatedUser(request);

    if (!authUser) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const cancelledTrip = await cancelTrip(authUser.userId, id);

    return NextResponse.json(
      {
        message: "Trip cancelled successfully",
        trip: cancelledTrip,
      },
      { status: 200 }
    );
  } catch (error) {
    if (error.code === "TRIP_NOT_FOUND") {
      return NextResponse.json(
        { message: "Trip not found" },
        { status: 404 }
      );
    }

    if (error.code === "TRIP_NOT_CANCELLABLE") {
      return NextResponse.json(
        { message: error.message },
        { status: 409 }
      );
    }

    console.error("Cancel trip error:", error);

    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}