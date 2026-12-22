
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { createAccessToken } from "@/lib/jwt";

export async function loginAdmin(data) {
  const { email, password } = data;

  // 1. Find user and admin relationship
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      admin: true,
    },
  });

  // 2. Check whether user exists and is an admin
  if (!user || !user.admin) {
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
    const error = new Error("Account is not active");
    error.code = "ACCOUNT_NOT_ACTIVE";
    throw error;
  }

  // 5. Generate access token
  const accessToken = await createAccessToken(user.id,"ADMIN");

  return {
    message: "Admin login successful",
    accessToken,
  };
}
