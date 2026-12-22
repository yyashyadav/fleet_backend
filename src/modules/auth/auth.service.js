
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { createAccessToken } from "@/lib/jwt";

export async function registerCustomer(data) {
  const { name, email, phone, password } = data;

  // 1. Check whether email or phone is already registered
    const existingUser = await prisma.user.findFirst({
        where: {
        OR: [
            { email },
            ...(phone ? [{ phone }] : []),
        ],
        },
    });
    if (existingUser) {
        const error = new Error("Email or phone number already registered");
        error.code = "USER_ALREADY_EXISTS";
        throw error;
    }
 

  // 2. Hash the password
    const passwordHash = await bcrypt.hash(password, 12);

    // 3. Create User and Customer together
    const customer = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
        data: {
            name,
            email,
            phone,
            passwordHash,
            status: "INACTIVE",
        },
        });

        return tx.customer.create({
        data: {
            userId: user.id,
        },
        });
    });

    return {
        message: "Customer registered successfully. Please verify your OTP.",
        customerId: customer.id,
    };
}



export async function verifyCustomerOtp(data) {
  const { email, otp } = data;

  // 1. Validate the development OTP
  if (otp !== "111111") {
    const error = new Error("Invalid OTP");
    error.code = "INVALID_OTP";
    throw error;
  }

  // 2. Find the user and activate the account
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    const error = new Error("User not found");
    error.code = "USER_NOT_FOUND";
    throw error;
  }

  if (user.status === "ACTIVE") {
    const error = new Error("Account is already verified");
    error.code = "ACCOUNT_ALREADY_ACTIVE";
    throw error;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      status: "ACTIVE",
    },
  });

  return {
    message: "Account verified successfully",
  };
}

export async function loginCustomer(data) {
  const { email, password } = data;

  // 1. Find user by email
  const user = await prisma.user.findUnique({
    where: { email },
  });

  // 2. Check whether user exists
  if (!user) {
    const error = new Error("Invalid email or password");
    error.code = "INVALID_CREDENTIALS";
    throw error;
  }

  // 3. Check account status
  if (user.status !== "ACTIVE") {
    const error = new Error("Please verify your account first");
    error.code = "ACCOUNT_NOT_ACTIVE";
    throw error;
  }

  // 4. Compare password with stored hash
  const isPasswordValid = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!isPasswordValid) {
    const error = new Error("Invalid email or password");
    error.code = "INVALID_CREDENTIALS";
    throw error;
  }

  // 5. Generate access token
  const accessToken = await createAccessToken(user.id,"CUSTOMER");

  console.log("Access token exists:", !!accessToken);
  console.log("Access token length:", accessToken?.length);

  return {
    message: "Login successful",
    accessToken,
  };
}

export async function getCustomerProfile(userId) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
      customer: {
        select: {
          id: true,
          customerType: true,
          companyName: true,
          gstin: true,
          billingAddress: true,
        },
      },
    },
  });

  if (!user || !user.customer) {
    const error = new Error("Customer profile not found");
    error.code = "CUSTOMER_NOT_FOUND";
    throw error;
  }

  return user;
}

export async function updateCustomerProfile(userId, data) {
  const {
    name,
    phone,
    customerType,
    companyName,
    gstin,
    billingAddress,
  } = data;

  // Check whether the customer exists
  const customer = await prisma.customer.findUnique({
    where: {
      userId,
    },
  });

  if (!customer) {
    const error = new Error("Customer profile not found");
    error.code = "CUSTOMER_NOT_FOUND";
    throw error;
  }

  // Update User and Customer together
  const updatedCustomer = await prisma.$transaction(async (tx) => {
    if (name !== undefined || phone !== undefined) {
      await tx.user.update({
        where: { id: userId },
        data: {
          ...(name !== undefined && { name }),
          ...(phone !== undefined && { phone }),
        },
      });
    }

    return tx.customer.update({
      where: { userId },
      data: {
        ...(customerType !== undefined && { customerType }),
        ...(companyName !== undefined && { companyName }),
        ...(gstin !== undefined && { gstin }),
        ...(billingAddress !== undefined && { billingAddress }),
      },
    });
  });

  return {
    message: "Customer profile updated successfully",
    customer: updatedCustomer,
  };
}

