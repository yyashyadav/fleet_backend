import { registerCustomer } from "@/modules/auth/auth.service";

export async function POST(request) {
  try {
    const body = await request.json();

    const { name, email, phone, password } = body;

    if (!name || !email || !password) {
      return Response.json(
        {
          code: "VALIDATION_ERROR",
          message: "Name, email and password are required",
        },
        { status: 400 }
      );
    }

    const result = await registerCustomer({
      name,
      email,
      phone,
      password,
    });

    return Response.json(
      {
        code: "CUSTOMER_REGISTERED",
        data: result,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Registration error:", error);

    if (error.code === "USER_ALREADY_EXISTS") {
      return Response.json(
        {
          code: error.code,
          message: error.message,
        },
        { status: 409 }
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