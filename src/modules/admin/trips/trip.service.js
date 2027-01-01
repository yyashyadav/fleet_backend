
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
                    assignedByAdminId,f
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


export async function reassignTrip(
    tripId,
    driverId,
    vehicleId,
    assignedByAdminId,
    reason
) {
    if (!driverId && !vehicleId) {
        throw createError(
            "MISSING_RESOURCES",
            "Provide a driver ID or vehicle ID"
        );
    }

    if (typeof reason !== "string" || !reason.trim()) {
        throw createError(
            "REASON_REQUIRED",
            "Reassignment reason is required"
        );
    }

    if (!assignedByAdminId) {
        throw createError(
            "ADMIN_ID_MISSING",
            "Admin ID is required"
        );
    }

    return await prisma.$transaction(
        async (tx) => {

            // 1. Find the existing trip
            const trip = await tx.trip.findUnique({
                where: { id: tripId },
            });

            if (!trip) {
                throw createError(
                    "TRIP_NOT_FOUND",
                    "Trip not found"
                );
            }

            // 2. Validate trip status
            const allowedStatuses = [
                "ASSIGNED",
                "ACCEPTED",
                "IN_PROGRESS",
            ];

            if (!allowedStatuses.includes(trip.status)) {
                throw createError(
                    "TRIP_NOT_REASSIGNABLE",
                    "Trip cannot be reassigned"
                );
            }

            // 3. Determine which resources are changing
            const changeDriver = Boolean(driverId);
            const changeVehicle = Boolean(vehicleId);

            if (changeDriver && driverId === trip.driverId) {
                throw createError(
                    "SAME_DRIVER",
                    "Driver is already assigned"
                );
            }

            if (changeVehicle && vehicleId === trip.vehicleId) {
                throw createError(
                    "SAME_VEHICLE",
                    "Vehicle is already assigned"
                );
            }

            const newDriverId = driverId || trip.driverId;
            const newVehicleId = vehicleId || trip.vehicleId;

            // 4. Validate the new driver
            if (changeDriver) {
                const driver = await tx.driver.findUnique({
                    where: { id: driverId },
                    include: {
                        user: {
                            select: { status: true },
                        },
                    },
                });

                if (!driver) {
                    throw createError(
                        "DRIVER_NOT_FOUND",
                        "Driver not found"
                    );
                }

                if (driver.user.status !== "ACTIVE") {
                    throw createError(
                        "DRIVER_INACTIVE",
                        "Driver is not active"
                    );
                }

                if (driver.availabilityStatus !== "AVAILABLE") {
                    throw createError(
                        "DRIVER_UNAVAILABLE",
                        "Driver is unavailable"
                    );
                }

                if (!driver.licenseVerified) {
                    throw createError(
                        "LICENSE_NOT_VERIFIED",
                        "Driver license is not verified"
                    );
                }

                if (
                    !driver.licenseExpiry ||
                    driver.licenseExpiry <= new Date()
                ) {
                    throw createError(
                        "LICENSE_INVALID",
                        "Driver license is expired"
                    );
                }

                // Reserve the new driver
                const result = await tx.driver.updateMany({
                    where: {
                        id: driverId,
                        availabilityStatus: "AVAILABLE",
                    },
                    data: {
                        availabilityStatus: "BUSY",
                    },
                });

                if (result.count !== 1) {
                    throw createError(
                        "DRIVER_UNAVAILABLE",
                        "Driver is no longer available"
                    );
                }
            }

            // 5. Validate and reserve the new vehicle
            if (changeVehicle) {
                const vehicle = await tx.vehicle.findUnique({
                    where: { id: vehicleId },
                });

                if (!vehicle) {
                    throw createError(
                        "VEHICLE_NOT_FOUND",
                        "Vehicle not found"
                    );
                }

                if (vehicle.status !== "AVAILABLE") {
                    throw createError(
                        "VEHICLE_UNAVAILABLE",
                        "Vehicle is unavailable"
                    );
                }

                const result = await tx.vehicle.updateMany({
                    where: {
                        id: vehicleId,
                        status: "AVAILABLE",
                    },
                    data: {
                        status: "IN_USE",
                    },
                });

                if (result.count !== 1) {
                    throw createError(
                        "VEHICLE_UNAVAILABLE",
                        "Vehicle is no longer available"
                    );
                }
            }

            const now = new Date();

            // 6. Close the previous assignment
            const previousAssignment =
                await tx.tripAssignment.updateMany({
                    where: {
                        tripId,
                        endedAt: null,
                    },
                    data: {
                        endedAt: now,
                    },
                });

            if (previousAssignment.count !== 1) {
                throw createError(
                    "INVALID_ASSIGNMENT_STATE",
                    "Expected exactly one active assignment"
                );
            }

            // 7. Release the previous driver
            if (changeDriver && trip.driverId) {
                await tx.driver.update({
                    where: { id: trip.driverId },
                    data: {
                        availabilityStatus: "AVAILABLE",
                    },
                });
            }

            // 8. Release the previous vehicle
            if (changeVehicle && trip.vehicleId) {
                await tx.vehicle.update({
                    where: { id: trip.vehicleId },
                    data: {
                        status: "AVAILABLE",
                    },
                });
            }

            // 9. Update the trip
            // Keep the existing trip status
            await tx.trip.update({
                where: { id: tripId },
                data: {
                    driverId: newDriverId,
                    vehicleId: newVehicleId,
                },
            });

            // 10. Create new assignment history
            await tx.tripAssignment.create({
                data: {
                    trip: {
                        connect: { id: tripId },
                    },
                    driver: {
                        connect: { id: newDriverId },
                    },
                    vehicle: {
                        connect: { id: newVehicleId },
                    },
                    assignedBy: {
                        connect: { id: assignedByAdminId },
                    },
                    reason: reason.trim(),
                },
            });

            // 11. Return updated trip
            return await tx.trip.findUnique({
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
                    assignments: {
                        orderBy: {
                            assignedAt: "desc",
                        },
                    },
                },
            });
        },
        {
            isolationLevel: "Serializable",
        }
    );
}

