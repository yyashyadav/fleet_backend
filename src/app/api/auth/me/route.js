import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request) {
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

  return Response.json(
    {
      code: "AUTHENTICATED",
      data: {
        userId: authUser.userId,
      },
    },
    { status: 200 }
  );
} 