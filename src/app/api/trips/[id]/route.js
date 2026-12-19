import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getTripById ,updateTrip } from "@/modules/trips/trip.service";
/*
In Next.js 16, dynamic route params is asynchronous, so we use:
const { id } = await params;
*/




export async function GET(request, { params }) {
  try {
    const authUser = await getAuthenticatedUser(request);

    if (!authUser) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const trip = await getTripById(authUser.userId, id);

    return NextResponse.json(
      {
        message: "Trip fetched successfully",
        trip,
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

    console.error("Get trip error:", error);

    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
// for PATCH request, we will update the trip details. We will first authenticate the user, then check if the trip exists and belongs to the authenticated user. If everything is fine, we will update the trip details and return the updated trip.

export async function PATCH(request, { params }) {
  try {
    const authUser = await getAuthenticatedUser(request);

    if (!authUser) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const allowedFields = [
        "pickupLocation",
        "destinationLocation",
        "loadDetails",
        ];

    const invalidFields = Object.keys(body).filter(
        (field) => !allowedFields.includes(field)
        );

        if (invalidFields.length > 0) {
        return NextResponse.json(
            {
            message: "Invalid fields",
            fields: invalidFields,
            },
            { status: 400 }
        );
    }
    if (
        (body.pickupLocation !== undefined &&
            (typeof body.pickupLocation !== "string" ||
            !body.pickupLocation.trim())) ||
        (body.destinationLocation !== undefined &&
            (typeof body.destinationLocation !== "string" ||
            !body.destinationLocation.trim())) ||
        (body.loadDetails !== undefined &&
            body.loadDetails !== null &&
            typeof body.loadDetails !== "string")
        ) {
        return NextResponse.json(
            { message: "Invalid field values" },
            { status: 400 }
        );
    }

    if (Object.keys(body).length === 0) {
      return NextResponse.json(
        { message: "At least one field is required" },
        { status: 400 }
      );
    }

    const updatedTrip = await updateTrip(
      authUser.userId,
      id,
      body
    );

    return NextResponse.json(
      {
        message: "Trip updated successfully",
        trip: updatedTrip,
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

    if (error.code === "TRIP_NOT_EDITABLE") {
      return NextResponse.json(
        { message: error.message },
        { status: 409 }
      );
    }

    console.error("Update trip error:", error);

    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}



