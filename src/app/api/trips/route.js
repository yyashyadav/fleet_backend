import { getAuthenticatedUser } from "@/lib/auth";
import { createTrip, getCustomerTrips } from "@/modules/trips/trip.service";

export async function POST(request) {
  try {
    // 1. Authenticate user
    const authUser = await getAuthenticatedUser(request);

    if (!authUser) {
      return Response.json(
        {
          code: "UNAUTHORIZED",
          message: "Please log in to continue",
        },
        { status: 401 }
      );
    }

    // 2. Read request body
    const body = await request.json();

    const {
      pickupLocation,
      destinationLocation,
    } = body;

    // 3. Validate required fields
    if (!pickupLocation || !destinationLocation) {
      return Response.json(
        {
          code: "VALIDATION_ERROR",
          message: "Pickup and destination are required",
        },
        { status: 400 }
      );
    }

    // 4. Create trip
    const trip = await createTrip(authUser.userId, body);

    return Response.json(
      {
        code: "TRIP_CREATED",
        data: trip,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Trip creation error:", error);

    if (error.code === "CUSTOMER_NOT_FOUND") {
      return Response.json(
        {
          code: error.code,
          message: error.message,
        },
        { status: 404 }
      );
    }

    return Response.json(
      {
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong",
      },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    // 1. Authenticate user
    const authUser = await getAuthenticatedUser(request);

    if (!authUser) {
      return Response.json(
        {
          code: "UNAUTHORIZED",
          message: "Please log in to continue",
        },
        { status: 401 }
      );
    }

    // 2. Fetch customer's trips
    const trips = await getCustomerTrips(authUser.userId);

    return Response.json(
      {
        code: "TRIPS_FETCHED",
        data: trips,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Fetch trips error:", error);

    if (error.code === "CUSTOMER_NOT_FOUND") {
      return Response.json(
        {
          code: error.code,
          message: error.message,
        },
        { status: 404 }
      );
    }

    return Response.json(
      {
        code: "INTERNAL_SERVER_ERROR",
        message: "Something went wrong",
      },
      { status: 500 }
    );
  }
}