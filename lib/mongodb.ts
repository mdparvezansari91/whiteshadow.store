import "server-only";

import { MongoClient, type Db } from "mongodb";

const databaseName = process.env.MONGODB_DB ?? "whiteshadow";

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function getClientPromise(): Promise<MongoClient> {
  if (!process.env.MONGODB_URI) {
    throw new Error("Missing MONGODB_URI environment variable");
  }

  if (!global._mongoClientPromise) {
    const client = new MongoClient(process.env.MONGODB_URI, {
      appName: "whiteshadow-store",
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
    });
    global._mongoClientPromise = client.connect();
  }

  return global._mongoClientPromise;
}

export async function getDatabase(): Promise<Db> {
  const connectedClient = await getClientPromise();
  return connectedClient.db(databaseName);
}

export async function pingDatabase(): Promise<boolean> {
  const db = await getDatabase();
  await db.command({ ping: 1 });
  return true;
}
