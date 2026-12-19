import { verifyAccessToken } from "@/lib/jwt";

export async function getAuthenticatedUser(request) {
  const cookieHeader = request.headers.get("cookie");

  if (!cookieHeader) {
    return null;
  }

  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((cookie) => {
      const [key, ...value] = cookie.trim().split("=");
      return [key, value.join("=")];
    })
  );

  const token = cookies.accessToken;

  if (!token) {
    return null;
  }

  const payload = await verifyAccessToken(token);

  if (!payload?.sub) {
    return null;
  }

  return {
    userId: payload.sub,
  };
}