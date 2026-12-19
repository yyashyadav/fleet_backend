
import { verifyCustomerOtp } from "@/modules/auth/auth.service";

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, otp } = body;

    // Basic validation
    if (!email || !otp) {
      return Response.json(
        {
          code: "VALIDATION_ERROR",
          message: "Email and OTP are required",
        },
        { status: 400 }
      );
    }

    const result = await verifyCustomerOtp({ email, otp });

    return Response.json(
      {
        code: "ACCOUNT_VERIFIED",
        data: result,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("OTP verification error:", error);

    const errors = {
      INVALID_OTP: { status: 400, message: "Invalid OTP" },
      USER_NOT_FOUND: { status: 404, message: "User not found" },
      ACCOUNT_ALREADY_ACTIVE: {
        status: 409,
        message: "Account is already verified",
      },
    };

    const knownError = errors[error.code];

    if (knownError) {
      return Response.json(
        {
          code: error.code,
          message: knownError.message,
        },
        { status: knownError.status }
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
