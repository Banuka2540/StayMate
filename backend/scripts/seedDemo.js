import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import { seedStayMateDemoData } from "../services/seedService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

async function run() {
    await connectDB();
    const result = await seedStayMateDemoData();
    console.log("StayMate demo data seed complete:", result);
    await mongoose.disconnect();
}

run().catch((err) => {
    console.error("SEED ERROR:", err);
    process.exit(1);
});
