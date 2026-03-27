import { openDB } from "idb";

import type { StoredMediaMeta } from "@/lib/types";

const DB_NAME = "parallel-play-media";
const STORE_NAME = "media";

interface StoredMediaRecord {
  id: string;
  blob: Blob;
  meta: StoredMediaMeta;
}

const dbPromise =
  typeof window === "undefined"
    ? null
    : openDB(DB_NAME, 1, {
        upgrade(database) {
          if (!database.objectStoreNames.contains(STORE_NAME)) {
            database.createObjectStore(STORE_NAME, { keyPath: "id" });
          }
        },
      });

export async function saveMediaRecord(input: {
  blob: Blob;
  kind: StoredMediaMeta["kind"];
  name: string;
  durationSec?: number;
}) {
  const id = crypto.randomUUID();
  const meta: StoredMediaMeta = {
    id,
    kind: input.kind,
    name: input.name,
    mimeType: input.blob.type,
    size: input.blob.size,
    createdAt: new Date().toISOString(),
    durationSec: input.durationSec,
  };

  if (!dbPromise) {
    return meta;
  }

  const database = await dbPromise;

  await database.put(STORE_NAME, {
    id,
    blob: input.blob,
    meta,
  } satisfies StoredMediaRecord);

  return meta;
}

export async function getMediaRecord(id: string) {
  if (!dbPromise) {
    return null;
  }

  const database = await dbPromise;

  return (await database.get(STORE_NAME, id)) as StoredMediaRecord | undefined;
}

export async function deleteMediaRecord(id: string) {
  if (!dbPromise) {
    return;
  }

  const database = await dbPromise;
  await database.delete(STORE_NAME, id);
}

export async function clearMediaRecords() {
  if (!dbPromise) {
    return;
  }

  const database = await dbPromise;
  await database.clear(STORE_NAME);
}
