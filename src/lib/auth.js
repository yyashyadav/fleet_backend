import { verifyAccessToken } from "@/lib/jwt";
import prisma from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";


async function getAuthenticatedPayload(request, expectedType, cookieName) {
  const cookieHeader = request.headers.get("cookie");

  if (!cookieHeader) return null;

  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((cookie) => {
      const [key, ...value] = cookie.trim().split("=");
      return [key, value.join("=")];
    })
  );

  const token = cookies[cookieName];

  if (!token) return null;

  const payload = await verifyAccessToken(token);

  if (!payload?.sub || payload.type !== expectedType) {
    return null;
  }

  return payload;
}


export async function getAuthenticatedUser(request) {

  const payload = await getAuthenticatedPayload(
  request,
  "CUSTOMER",
  "customerAccessToken"
);

  if (!payload) return null;
  // const cookieHeader = request.headers.get("cookie");

  // if (!cookieHeader) return null;

  // const cookies = Object.fromEntries(
  //   cookieHeader.split(";").map((cookie) => {
  //     const [key, ...value] = cookie.trim().split("=");
  //     return [key, value.join("=")];
  //   })
  // );

  // const token = cookies.accessToken;

  // if (!token) return null;

  // // Verify JWT
  // const payload = await verifyAccessToken(token);

  // if (!payload?.sub || payload.type !== "CUSTOMER") {
  //   return null;
  // }

  // Verify current user status and customer record
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      status: true,
      customer: {
        select: {
          id: true,
        },
      },
    },
  });

  if (!user || user.status !== "ACTIVE" || !user.customer) {
    return null;
  }

  return {
    userId: user.id,
    customerId: user.customer.id,
  };
}




export async function getAuthenticatedAdmin(request) {
  const payload = await getAuthenticatedPayload(
  request,
  "ADMIN",
  "adminAccessToken"
);
  if (!payload) return null;
  // // 1. Read the access token from the cookie
  // const cookieHeader = request.headers.get("cookie");

  // if (!cookieHeader) {
  //   return null;
  // }

  // const cookies = Object.fromEntries(
  //   cookieHeader.split(";").map((cookie) => {
  //     const [key, ...value] = cookie.trim().split("=");
  //     return [key, value.join("=")];
  //   })
  // );

  // const token = cookies.accessToken;

  // if (!token) {
  //   return null;
  // }

  // // 2. Verify JWT
  // const payload = await verifyAccessToken(token);

  // if (!payload?.sub || payload.type !== "ADMIN") {
  //   return null;
  // }

  // 3. Verify admin account in database
  const user = await prisma.user.findUnique({
    where: {
      id: payload.sub,
    },
    select: {
      id: true,
      status: true,
      admin: {
        select: {
          id: true,
        },
      },
    },
  });

  // 4. Check account and admin status
  if (!user || user.status !== "ACTIVE" || !user.admin) {
    return null;
  }

  return {
    userId: user.id,
    adminId: user.admin.id,
  };
}


export async function authorizeAdmin(request, permissionKey) {
  // 1. Check authentication
  const admin = await getAuthenticatedAdmin(request);

  if (!admin) {
    return {
      error: "UNAUTHORIZED",
      status: 401,
    };
  }

  // 2. Check permission
  const allowed = await hasPermission(
    admin.adminId,
    permissionKey
  );

  if (!allowed) {
    return {
      error: "FORBIDDEN",
      status: 403,
    };
  }

  // 3. Allow access
  return { admin };
}
//driver authentication

export async function getAuthenticatedDriver(request) {
  const payload = await getAuthenticatedPayload(
    request,
    "DRIVER",
    "driverAccessToken"
  );

  if (!payload) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      status: true,
      driver: {
        select: {
          id: true,
          availabilityStatus: true,
        },
      },
    },
  });

  if (!user || user.status !== "ACTIVE" || !user.driver) {
    return null;
  }

  return {
    userId: user.id,
    driverId: user.driver.id,
    availabilityStatus: user.driver.availabilityStatus,
  };
}
