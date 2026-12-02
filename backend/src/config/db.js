import mongoose from "mongoose";

export default async function connectDB(options = {}) {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is missing");
  await mongoose.connect(uri, options);
  console.log("MongoDB connected");
}
