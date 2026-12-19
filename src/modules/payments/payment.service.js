import prisma from "@/lib/prisma";

export async function createPayment(userId, data) {
  const { tripId, amount, method } = data;

  // 1. Verify that the trip belongs to this customer
  const trip = await prisma.trip.findFirst({
    where: {
      id: tripId,
      customer: {
        userId,
      },
    },
  });

  if (!trip) {
    const error = new Error("Trip not found");
    error.code = "TRIP_NOT_FOUND";
    throw error;
  }

  // 2. Check whether the trip can receive payments
  if (["CANCELLED", "COMPLETED"].includes(trip.status)) {
    const error = new Error("Payment is not allowed for this trip");
    error.code = "PAYMENT_NOT_ALLOWED";
    throw error;
  }

  // 3. Create payment with PENDING status
  const payment = await prisma.payment.create({
    data: {
      trip: {
        connect: {
          id: tripId,
        },
      },
      amount,
      method,
      status: "PENDING",
    },
  });

  return payment;
}