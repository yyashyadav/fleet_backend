import prisma from "@/lib/prisma";
/*
export async function createTrip(userId, data) {
  const {
    pickupLocation,
    destinationLocation,
    loadDetails,
  } = data;

  // 1. Find the customer profile linked to this user
  const customer = await prisma.customer.findUnique({
    where: {
      userId,
    },
  });
  //in this we handle the case where customer profile is not found or it is just driver or admin and throw an error with a specific code 

  if (!customer) {
    const error = new Error("Customer profile not found");
    error.code = "CUSTOMER_NOT_FOUND";
    throw error;
  }

  // 2. Create the trip
  const trip = await prisma.trip.create({
    data: {
      customerId: customer.id,
      pickupLocation,
      destinationLocation,
      loadDetails,
    },
  });

  return trip;
}

*/

export async function createTrip(userId, data) {
  const {
    pickupLocation,
    destinationLocation,
    loadDetails,
  } = data;

  const trip = await prisma.trip.create({
    data: {
      pickupLocation,
      destinationLocation,
      loadDetails,

      customer: {
        connect: {
          userId: userId,
        },
      },
    },
  });

  return trip;
}

/*
export async function getCustomerTrips(userId) {
  const customer = await prisma.customer.findUnique({
    where: {
      userId,
    },
  });

  if (!customer) {
    const error = new Error("Customer profile not found");
    error.code = "CUSTOMER_NOT_FOUND";
    throw error;
  }

  const trips = await prisma.trip.findMany({
    where: {
      customerId: customer.id,
    },
    include: {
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
  });

  return trips;
}
*/

export async function getCustomerTrips(userId) {
  const trips = await prisma.trip.findMany({
    where: {
      customer: {
        userId,
      },
    },
    include: {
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
  });

  return trips;
}

export async function getTripById(userId, tripId) {
  const trip = await prisma.trip.findFirst({
    where: {
      id: tripId,
      customer: {
        userId,
      },
    },
    include: {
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

  if (!trip) {
    const error = new Error("Trip not found");
    error.code = "TRIP_NOT_FOUND";
    throw error;
  }

  return trip;
}
// User can update the trip only if it is in PENDING status. Once the trip is accepted by a driver, it cannot be updated by the customer anymore.

export async function updateTrip(userId, tripId, data) {
  const { pickupLocation, destinationLocation, loadDetails } = data;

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

  if (trip.status !== "PENDING") {
    const error = new Error("Only pending trips can be updated");
    error.code = "TRIP_NOT_EDITABLE";
    throw error;
  }

  const updatedTrip = await prisma.trip.update({
    where: {
      id: tripId,
    },
    data: {
      ...(pickupLocation !== undefined && { pickupLocation }),
      ...(destinationLocation !== undefined && { destinationLocation }),
      ...(loadDetails !== undefined && { loadDetails }),
    },
  });

  return updatedTrip;
}

// User can cancel the trip only if it is in PENDING or ASSIGNED status. Once the trip is completed or cancelled, it cannot be cancelled by the customer anymore.

export async function cancelTrip(userId, tripId) {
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

  if (!["PENDING", "ASSIGNED"].includes(trip.status)) {
    const error = new Error("This trip cannot be cancelled");
    error.code = "TRIP_NOT_CANCELLABLE";
    throw error;
  }

  return await prisma.trip.update({
    where: {
      id: tripId,
    },
    data: {
      status: "CANCELLED",
    },
  });
}