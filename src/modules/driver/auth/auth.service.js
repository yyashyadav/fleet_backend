import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { createAccessToken } from "@/lib/jwt";

export async function loginDriver(data) {
    const { email, password } = data;

    // 1. Find user and driver relationship
    const user = await prisma.user.findUnique({
        where: { email },
        include: {
            driver: true,
        },
    });

    // 2. Check whether user exists and has a driver profile
    if (!user || !user.driver) {
        const error = new Error("Invalid email or password");
        error.code = "INVALID_CREDENTIALS";
        throw error;
    }

    // 3. Verify password
    const isPasswordValid = await bcrypt.compare(
        password,
        user.passwordHash
    );

    if (!isPasswordValid) {
        const error = new Error("Invalid email or password");
        error.code = "INVALID_CREDENTIALS";
        throw error;
    }

    // 4. Check account status
    if (user.status !== "ACTIVE") {
        const error = new Error("Driver account is not active");
        error.code = "ACCOUNT_NOT_ACTIVE";
        throw error;
    }

    // 5. Generate driver access token
    const accessToken = await createAccessToken(
        user.id,
        "DRIVER"
    );

    return {
        message: "Driver login successful",
        accessToken,
    };
}

