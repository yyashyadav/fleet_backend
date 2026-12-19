import "dotenv/config";
import prisma from "./src/lib/prisma.js";

// import prisma from "@/lib/prisma";

async function main() {
  try {
    const users = await prisma.user.findMany();

    console.log("Database connected successfully!");
    console.log("Users:", users);
  } catch (error) {
    console.error("Database connection failed:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();