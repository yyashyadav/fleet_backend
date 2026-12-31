
import prisma from "@/lib/prisma";

function createError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
}

export async function assignTrip(
    tripId,
    driverId,
    vehicleId,
    assignedByAdminId
) {
    return await prisma.$transaction(
        async (tx) => {
            // 1. Find the trip
            const trip = await tx.trip.findUnique({
                where: { id: tripId },
            });

            if (!trip) {
                throw createError("TRIP_NOT_FOUND", "Trip not found");
            }

            if (trip.status !== "PENDING") {
                throw createError(
                    "TRIP_NOT_ASSIGNABLE",
                    "Only pending trips can be assigned"
                );
            }

            // 2. Find the driver and associated user
            const driver = await tx.driver.findUnique({
                where: { id: driverId },
                include: {
                    user: {
                        select: { status: true },
                    },
                },
            });

            if (!driver) {
                throw createError("DRIVER_NOT_FOUND", "Driver not found");
            }

            if (driver.user.status !== "ACTIVE") {
                throw createError("DRIVER_INACTIVE", "Driver is not active");
            }

            if (driver.availabilityStatus !== "AVAILABLE") {
                throw createError("DRIVER_UNAVAILABLE", "Driver is unavailable");
            }

            if (!driver.licenseVerified) {
                throw createError(
                    "LICENSE_NOT_VERIFIED",
                    "Driver license is not verified"
                );
            }

            if (!driver.licenseExpiry || driver.licenseExpiry <= new Date()) {
                throw createError(
                    "LICENSE_INVALID",
                    "Driver license is expired or expiry is missing"
                );
            }

            // 3. Find the vehicle
            const vehicle = await tx.vehicle.findUnique({
                where: { id: vehicleId },
            });

            if (!vehicle) {
                throw createError("VEHICLE_NOT_FOUND", "Vehicle not found");
            }

            if (vehicle.status !== "AVAILABLE") {
                throw createError("VEHICLE_UNAVAILABLE", "Vehicle is unavailable");
            }

            // 4. Reserve the driver atomically
            const driverUpdate = await tx.driver.updateMany({
                where: {
                    id: driverId,
                    availabilityStatus: "AVAILABLE",
                },
                data: {
                    availabilityStatus: "BUSY",
                },
            });

            if (driverUpdate.count !== 1) {
                throw createError(
                    "DRIVER_UNAVAILABLE",
                    "Driver is no longer available"
                );
            }

            // 5. Reserve the vehicle atomically
            const vehicleUpdate = await tx.vehicle.updateMany({
                where: {
                    id: vehicleId,
                    status: "AVAILABLE",
                },
                data: {
                    status: "IN_USE",
                },
            });

            if (vehicleUpdate.count !== 1) {
                throw createError(
                    "VEHICLE_UNAVAILABLE",
                    "Vehicle is no longer available"
                );
            }

            // 6. Update the trip atomically
            const tripUpdate = await tx.trip.updateMany({
                where: {
                    id: tripId,
                    status: "PENDING",
                },
                data: {
                    driverId,
                    vehicleId,
                    status: "ASSIGNED",
                },
            });

            if (tripUpdate.count !== 1) {
                throw createError(
                    "TRIP_NOT_ASSIGNABLE",
                    "Trip is no longer available for assignment"
                );
            }

            // 7. Create assignment history
            const assignment = await tx.tripAssignment.create({
                data: {
                    tripId,
                    driverId,
                    vehicleId,
                    assignedByAdminId,
                },
            });

            // 8. Return updated trip
            const updatedTrip = await tx.trip.findUnique({
                where: { id: tripId },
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
                    assignments: true,
                },
            });

            return updatedTrip;
        },
        {
            isolationLevel: "Serializable",
        }
    );
}
