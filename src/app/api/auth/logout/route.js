export async function POST() {
  return Response.json(
    {
      code: "LOGOUT_SUCCESS",
      message: "Logged out successfully",
    },
    {
      status: 200,
      headers: {
        "Set-Cookie":
          "customerAccessToken=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0" +
          (process.env.NODE_ENV === "production" ? "; Secure" : ""),
      },
    }
  );
}