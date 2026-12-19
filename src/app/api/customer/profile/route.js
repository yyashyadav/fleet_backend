import { getAuthenticatedUser } from "@/lib/auth";
import { getCustomerProfile,updateCustomerProfile } from "@/modules/auth/auth.service";

export async function GET(request) {
  try {
    // 1. Authenticate the user
    const authUser = await getAuthenticatedUser(request);

    if (!authUser) {
      return Response.json(
        {
          code: "UNAUTHORIZED",
          message: "Please log in to continue",
        },
        { status: 401 }
      );
    }

    // 2. Fetch the authenticated user's customer profile
    const profile = await getCustomerProfile(authUser.userId);

    // 3. Return profile
    return Response.json(
      {
        code: "PROFILE_FETCHED",
        data: profile,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Profile error:", error);

    if (error.code === "CUSTOMER_NOT_FOUND") {
      return Response.json(
        {
          code: error.code,
          message: error.message,
        },
        { status: 404 }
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


export async function PATCH(request) {
  try {
    // 1. Authenticate the user
    const authUser = await getAuthenticatedUser(request);

    if (!authUser) {
      return Response.json(
        {
          code: "UNAUTHORIZED",
          message: "Please log in to continue",
        },
        { status: 401 }
      );
    }

    // 2. Read update data
    const body = await request.json();

    if (Object.keys(body).length === 0) {
      return Response.json(
        {
          code: "EMPTY_UPDATE",
          message: "Provide at least one field to update",
        },
        { status: 400 }
      );
    }

    // 3. Update authenticated customer's profile
    const result = await updateCustomerProfile(authUser.userId, body);

    return Response.json(
      {
        code: "PROFILE_UPDATED",
        data: result,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("Profile update error:", error);

    if (error.code === "CUSTOMER_NOT_FOUND") {
      return Response.json(
        {
          code: error.code,
          message: error.message,
        },
        { status: 404 }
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