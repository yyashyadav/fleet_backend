
import prisma from "@/lib/prisma";

function createError(code, message) {
    const error = new Error(message);
    error.code = code;
    throw error;
}

export async function createVehicle(data) {
    const {
        registrationNumber,
        vehicleType,
        brand,
        model,
        capacity,
    } = data;

    // 1. Validate required fields
    if (!registrationNumber || !vehicleType) {
        createError(
            "MISSING_FIELDS",
            "Registration number and vehicle type are required"
        );
    }

    // 2. Validate capacity if provided
    if (
        capacity !== undefined &&
        capacity !== null &&
        (!Number.isFinite(capacity) || capacity <= 0)
    ) {
        createError(
            "INVALID_CAPACITY",
            "Capacity must be a positive number"
        );
    }

    try {
        // 3. Create vehicle
        return await prisma.vehicle.create({
            data: {
                registrationNumber: registrationNumber.trim().toUpperCase(),
                vehicleType: vehicleType.trim(),
                brand: brand?.trim() || null,
                model: model?.trim() || null,
                capacity: capacity ?? null,
            },
        });
    } catch (error) {
        // 4. Handle duplicate registration number
        if (error.code === "P2002") {
            createError(
                "VEHICLE_ALREADY_EXISTS",
                "A vehicle with this registration number already exists"
            );
        }

        throw error;
    }
}


export async function getVehicles(page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [vehicles, totalVehicles] = await prisma.$transaction([
        prisma.vehicle.findMany({
            skip,
            take: limit,
            include: {
                trackingDevice: true,
            },
            orderBy: {
                createdAt: "desc",
            },
        }),

        prisma.vehicle.count(),
    ]);

    return {
        vehicles,
        pagination: {
            currentPage: page,
            limit,
            totalVehicles,
            totalPages: Math.ceil(totalVehicles / limit),
        },
    };
}


export async function getVehicleById(vehicleId) {
    const vehicle = await prisma.vehicle.findUnique({
        where: {
            id: vehicleId,
        },
        include: {
            trackingDevice: true,
            trips: {
                select: {
                    id: true,
                    pickupLocation: true,
                    destinationLocation: true,
                    status: true,
                    createdAt: true,
                },
                orderBy: {
                    createdAt: "desc",
                },
            },
            assignments: {
                orderBy: {
                    assignedAt: "desc",
                },
                include: {
                    driver: {
                        include: {
                            user: {
                                select: {
                                    id: true,
                                    name: true,
                                    email: true,
                                    phone: true,
                                },
                            },
                        },
                    },
                    trip: {
                        select: {
                            id: true,
                            status: true,
                            pickupLocation: true,
                            destinationLocation: true,
                        },
                    },
                },
            },
        },
    });

    if (!vehicle) {
        const error = new Error("Vehicle not found");
        error.code = "VEHICLE_NOT_FOUND";
        throw error;
    }

    return vehicle;
}

