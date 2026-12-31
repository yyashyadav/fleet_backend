
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";

function createError(code, message) {
    const error = new Error(message);
    error.code = code;
    throw error;
}

export async function createDriver(data) {
    const {
        name,
        email,
        phone,
        password,
        licenseNumber,
        licenseExpiry,
    } = data;

    // 1. Validate required fields
    if (!email || !licenseNumber || !licenseExpiry) {
        createError(
            "MISSING_FIELDS",
            "Email, license number and license expiry are required"
        );
    }

    // 2. Validate license expiry
    const expiryDate = new Date(licenseExpiry);

    if (
        Number.isNaN(expiryDate.getTime()) ||
        expiryDate <= new Date()
    ) {
        createError(
            "INVALID_LICENSE_EXPIRY",
            "License expiry must be a valid future date"
        );
    }

    try {
        return await prisma.$transaction(async (tx) => {
            // 3. Find existing User by email or phone
            const existingUsers = await tx.user.findMany({
                where: {
                    OR: [
                        { email },
                        ...(phone ? [{ phone }] : []),
                    ],
                },
                include: {
                    driver: true,
                },
            });

            // Email and phone must identify the same User
            if (existingUsers.length > 1) {
                createError(
                    "USER_DETAILS_CONFLICT",
                    "Email and phone belong to different users"
                );
            }

            const existingUser = existingUsers[0];

            // 4. Existing User: create only the Driver profile
            if (existingUser) {
                if (existingUser.email !== email) {
                    createError(
                        "USER_DETAILS_CONFLICT",
                        "Email does not match the existing user"
                    );
                }

                if (
                    phone &&
                    existingUser.phone &&
                    existingUser.phone !== phone
                ) {
                    createError(
                        "USER_DETAILS_CONFLICT",
                        "Phone does not match the existing user"
                    );
                }

                if (existingUser.driver) {
                    createError(
                        "DRIVER_ALREADY_EXISTS",
                        "This user already has a driver profile"
                    );
                }

                // Add phone only when the existing User has no phone
                if (phone && !existingUser.phone) {
                    await tx.user.update({
                        where: { id: existingUser.id },
                        data: { phone },
                    });
                }

                // Create Driver linked to existing User
                return await tx.driver.create({
                    data: {
                        userId: existingUser.id,
                        licenseNumber,
                        licenseExpiry: expiryDate,
                        licenseVerified: true,
                        availabilityStatus: "OFFLINE",
                    },
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                phone: true,
                                status: true,
                            },
                        },
                    },
                });
            }

            // 5. New User: name and password are required
            if (!name || !password) {
                createError(
                    "MISSING_FIELDS",
                    "Name and password are required for a new user"
                );
            }

            // 6. Hash password
            const passwordHash = await bcrypt.hash(password, 12);

            // 7. Create User and Driver together
            const user = await tx.user.create({
                data: {
                    name,
                    email,
                    phone: phone || null,
                    passwordHash,
                    status: "ACTIVE",

                    driver: {
                        create: {
                            licenseNumber,
                            licenseExpiry: expiryDate,
                            licenseVerified: true,
                            availabilityStatus: "OFFLINE",
                        },
                    },
                },
                include: {
                    driver: true,
                },
            });

            // 8. Return safe response
            return {
                ...user.driver,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    phone: user.phone,
                    status: user.status,
                },
            };
        });
    } catch (error) {
        if (error.code === "P2002") {
            createError(
                "DUPLICATE_DRIVER_DETAILS",
                "Email, phone or license number is already registered"
            );
        }

        throw error;
    }
}


export async function getDrivers(page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [drivers, totalDrivers] = await prisma.$transaction([
        prisma.driver.findMany({
            skip,
            take: limit,
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        status: true,
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        }),

        prisma.driver.count(),
    ]);

    return {
        drivers,
        pagination: {
            currentPage: page,
            limit,
            totalDrivers,
            totalPages: Math.ceil(totalDrivers / limit),
        },
    };
}



export async function getDriverById(driverId) {
    const driver = await prisma.driver.findUnique({
        where: {
            id: driverId,
        },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    status: true,
                },
            },
            trips: {
                select: {
                    id: true,
                    pickupLocation: true,
                    destinationLocation: true,
                    status: true,
                    createdAt: true,
                    vehicle: {
                        select: {
                            id: true,
                            registrationNumber: true,
                            vehicleType: true,
                        },
                    },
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
                    vehicle: {
                        select: {
                            id: true,
                            registrationNumber: true,
                            vehicleType: true,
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

    if (!driver) {
        const error = new Error("Driver not found");
        error.code = "DRIVER_NOT_FOUND";
        throw error;
    }

    return driver;
}
