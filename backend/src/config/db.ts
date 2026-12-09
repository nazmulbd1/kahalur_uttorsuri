import mongoose from "mongoose";
import { env } from "./env";

export async function connectDatabase(): Promise<void> {
  mongoose.set("strictQuery", true);
  await mongoose.connect(env.MONGODB_URI);
  console.log("MongoDB ডাটাবেস সংযুক্ত হয়েছে");
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
