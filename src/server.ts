import { app } from "./app.js";
import { connectDb, disconnectDb } from "./db.js";

const mongoUri = process.env.MONGO_URI;
const mongoDb = process.env.MONGO_DB;
const host = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? 3000);

if (!mongoUri) {
  throw new Error("MONGO_URI is required");
}

await connectDb(mongoUri, mongoDb);

const server = app.listen(port, host, () => {
  console.log(`API listening on http://${host}:${port}`);
});

const shutdown = async () => {
  server.close(async () => {
    await disconnectDb();
    process.exit(0);
  });
};

process.on("SIGINT", () => {
  void shutdown();
});

process.on("SIGTERM", () => {
  void shutdown();
});
