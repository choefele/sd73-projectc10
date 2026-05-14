import mongoose from "mongoose";

export const connectDb = async (mongoUri: string, dbName?: string) => {
  await mongoose.connect(mongoUri, dbName ? { dbName } : undefined);
};

export const disconnectDb = async () => {
  await mongoose.disconnect();
};
