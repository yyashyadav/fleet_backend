import "dotenv/config";
import { createAccessToken } from "./src/lib/jwt.js";

const token = await createAccessToken("test-user-id");

console.log("Generated JWT:", token);
