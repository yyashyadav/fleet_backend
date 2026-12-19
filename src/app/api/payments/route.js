import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { createPayment } from "@/modules/payments/payment.service";

const allowedMethods = [
  "CASH",
  "UPI",
  "CARD",
  "BANK_TRANSFER",
  "ONLINE",
];

export async function POST(request) {
  try {
    // 1. Authenticate customer
    const authUser = await getAuthenticatedUser(request);

    if (!authUser) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    // 2. Read request body
    const body = await request.json();
    const { tripId, amount, method } = body;

    // 3. Validate required fields
    if (!tripId || amount === undefined || !method) {
      return NextResponse.json(
        { message: "tripId, amount and method are required" },
        { status: 400 }
      );
    }

    if (
      typeof amount !== "number" ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return NextResponse.json(
        { message: "Amount must be a positive number" },
        { status: 400 }
      );
    }

    if (!allowedMethods.includes(method)) {
      return NextResponse.json(
        { message: "Invalid payment method" },
        { status: 400 }
      );
    }

    // 4. Create payment
    const payment = await createPayment(authUser.userId, body);

    return NextResponse.json(
      {
        message: "Payment created successfully",
        payment,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error.code === "TRIP_NOT_FOUND") {
      return NextResponse.json(
        { message: "Trip not found" },
        { status: 404 }
      );
    }

    if (error.code === "PAYMENT_NOT_ALLOWED") {
      return NextResponse.json(
        { message: error.message },
        { status: 409 }
      );
    }

    console.error("Create payment error:", error);

    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}