
import { loginDriver } from "@/modules/driver/auth/auth.service";

export async function POST(request) {
    try {
        const body = await request.json();
        const { email, password } = body;

        if (!email || !password) {
            return Response.json(
                {
                    success: false,
                    message: "Email and password are required",
                },
                { status: 400 }
            );
        }

        const result = await loginDriver({ email, password });

        const response = Response.json(
            {
                success: true,
                code: "LOGIN_SUCCESS",
                message: result.message,
            },
            { status: 200 }
        );

        response.headers.append(
            "Set-Cookie",
            `driverAccessToken=${result.accessToken}; HttpOnly; Path=/; SameSite=Lax; Max-Age=900${process.env.NODE_ENV === "production" ? "; Secure" : ""
            }`
        );

        return response;
    } catch (error) {
        console.error("Driver login error:", error);

        if (error.code === "INVALID_CREDENTIALS") {
            return Response.json(
                { success: false, message: "Invalid email or password" },
                { status: 401 }
            );
        }

        if (error.code === "ACCOUNT_NOT_ACTIVE") {
            return Response.json(
                { success: false, message: error.message },
                { status: 403 }
            );
        }

        return Response.json(
            {
                success: false,
                message: "Something went wrong",
            },
            { status: 500 }
        );
    }
}
