import { loginCustomer } from "@/modules/auth/auth.service";

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return Response.json(
        {
          code: "VALIDATION_ERROR",
          message: "Email and password are required",
        },
        { status: 400 }
      );
    }

    const result = await loginCustomer({ email, password });

    const cookieOptions = [
        "HttpOnly",
        process.env.NODE_ENV === "production" ? "Secure" : "",
        "SameSite=Lax",
        "Path=/",
        "Max-Age=900",
    ].filter(Boolean).join("; ");
    
    

    return Response.json(
    {
        code: "LOGIN_SUCCESS",
        data: {
        message: result.message,
        },
    },
    {
        status: 200,
        headers: {
        "Set-Cookie": `customerAccessToken=${result.accessToken}; ${cookieOptions}`,
        },
    }
    );

  } catch (error) {
    console.error("Login error:", error);

    if (error.code === "INVALID_CREDENTIALS") {
      return Response.json(
        {
          code: error.code,
          message: error.message,
        },
        { status: 401 }
      );
    }

    if (error.code === "ACCOUNT_NOT_ACTIVE") {
      return Response.json(
        {
          code: error.code,
          message: error.message,
        },
        { status: 403 }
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