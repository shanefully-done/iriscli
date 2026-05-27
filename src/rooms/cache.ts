import * as fs from "node:fs";
import * as path from "node:path";
import { getConfigDir } from "../config/loader.ts";
import { IrisClient } from "../iris/client.ts";
import type { RoomCache, RoomCacheEntry, IrisQueryRow } from "../models/types.ts";

const CACHE_FILENAME = "rooms.json";

function cachePath(): string {
  return path.join(getConfigDir(), CACHE_FILENAME);
}

export function loadCache(): RoomCache | null {
  try {
    const raw = fs.readFileSync(cachePath(), "utf-8");
    const entries = JSON.parse(raw) as Array<[string, RoomCacheEntry]>;
    return new Map(entries);
  } catch {
    return null;
  }
}

export function saveCache(cache: RoomCache): void {
  const dir = getConfigDir();
  fs.mkdirSync(dir, { recursive: true });
  const entries = Array.from(cache.entries());
  fs.writeFileSync(cachePath(), JSON.stringify(entries, null, 2));
}

export function resolveRoom(nameOrId: string, cache: RoomCache): string | null {
  const entry = cache.get(nameOrId);
  if (entry) return entry.chatId;

  for (const [, entry] of cache) {
    if (entry.chatId === nameOrId) return entry.chatId;
  }

  return null;
}

export function findEntryByChatId(
  chatId: string,
  cache: RoomCache
): RoomCacheEntry | null {
  for (const [, entry] of cache) {
    if (entry.chatId === chatId) return entry;
  }
  return null;
}

export function getUniqueRooms(cache: RoomCache): RoomCacheEntry[] {
  const seen = new Set<string>();
  const result: RoomCacheEntry[] = [];
  for (const [, entry] of cache) {
    if (seen.has(entry.chatId)) continue;
    seen.add(entry.chatId);
    result.push(entry);
  }
  return result.sort((a, b) => a.shortId - b.shortId);
}

export async function buildCache(client: IrisClient): Promise<RoomCache> {
  const oldCache = loadCache();
  const oldByChatId = new Map<string, RoomCacheEntry>();
  if (oldCache) {
    for (const [, entry] of oldCache) {
      if (!oldByChatId.has(entry.chatId)) {
        oldByChatId.set(entry.chatId, entry);
      }
    }
  }

  let nextId = oldByChatId.size > 0
    ? Math.max(...[...oldByChatId.values()].map((e) => e.shortId)) + 1
    : 0;

  const cache: RoomCache = new Map();

  const [roomsRes, openLinksRes, friendsRes] = await Promise.all([
    client.query(
      "SELECT id, type, members, meta, private_meta, link_id, active_members_count FROM chat_rooms"
    ),
    client.query("SELECT id, name FROM db2.open_link"),
    client.query("SELECT id, name FROM db2.friends"),
  ]);

  const openLinks = new Map<string, string>();
  if (openLinksRes.data) {
    for (const row of openLinksRes.data) {
      if (row.id && row.name) openLinks.set(row.id, row.name);
    }
  }

  const friends = new Map<string, string>();
  if (friendsRes.data) {
    for (const row of friendsRes.data) {
      if (row.id && row.name) friends.set(row.id, row.name);
    }
  }

  const rooms = roomsRes.data ?? [];

  for (const room of rooms) {
    const chatId = room.id;
    const roomType = room.type;
    if (!chatId || !roomType) continue;

    const existing = oldByChatId.get(chatId);
    let displayName = existing?.customName ?? "";

    if (!displayName) {
      if (room.private_meta) {
        try {
          const meta = JSON.parse(room.private_meta);
          if (meta.name) {
            displayName = meta.name;
          }
        } catch {
          // not valid JSON
        }
      }
    }

    if (!displayName) {
      switch (roomType) {
        case "DirectChat": {
          if (room.members) {
            try {
              const memberIds = JSON.parse(room.members) as string[];
              const otherId = memberIds[0];
              if (otherId) {
                displayName = friends.get(otherId) ?? chatId;
              }
            } catch {
              displayName = chatId;
            }
          }
          break;
        }
        case "MultiChat": {
          if (room.meta) {
            try {
              const metaEntries = JSON.parse(room.meta) as Array<{
                type: number;
                content: string;
              }>;
              const nameEntry = metaEntries.find((e) => e.type === 3);
              if (nameEntry) {
                displayName = nameEntry.content;
              }
            } catch {
              // not valid JSON
            }
          }
          break;
        }
        case "OM":
        case "OD": {
          if (room.link_id) {
            displayName = openLinks.get(room.link_id) ?? chatId;
          }
          break;
        }
        case "PlusChat": {
          if (room.members) {
            try {
              const memberIds = JSON.parse(room.members) as string[];
              const otherId = memberIds[0];
              if (otherId) {
                displayName = friends.get(otherId) ?? chatId;
              }
            } catch {
              displayName = chatId;
            }
          }
          break;
        }
        case "MemoChat": {
          displayName = "나에게보내기";
          break;
        }
      }
    }

    if (!displayName) {
      displayName = chatId;
    }

    const shortId = existing?.shortId ?? nextId++;
    const entry: RoomCacheEntry = {
      chatId,
      displayName,
      type: roomType,
      shortId,
      ...(existing?.customName ? { customName: existing.customName } : {}),
    };

    cache.set(String(shortId), entry);
    cache.set(displayName, entry);
  }

  saveCache(cache);
  return cache;
}

export async function getOrBuildCache(
  client: IrisClient
): Promise<RoomCache> {
  const cached = loadCache();
  if (cached && cached.size > 0) return cached;
  return buildCache(client);
}

export function updateCacheFromEvent(
  roomName: string,
  chatId: string,
  senderName: string
): void {
  if (!roomName || !chatId) return;

  const cache = loadCache() ?? new Map<string, RoomCacheEntry>();

  const existingEntry = [...cache.values()].find(
    (e) => e.chatId === chatId
  );

  if (existingEntry && existingEntry.displayName !== String(existingEntry.shortId) && existingEntry.displayName !== chatId) return;

  const shortId = existingEntry?.shortId ?? Math.max(0, ...[...cache.values()].map((e) => e.shortId)) + 1;

  const entry: RoomCacheEntry = {
    chatId,
    displayName: roomName,
    type: existingEntry?.type ?? "DirectChat",
    shortId,
    ...(existingEntry?.customName ? { customName: existingEntry.customName } : {}),
  };

  if (existingEntry) {
    for (const [key, val] of cache) {
      if (val.chatId === chatId) {
        cache.delete(key);
      }
    }
  }

  cache.set(String(shortId), entry);
  cache.set(roomName, entry);

  if (senderName && senderName !== roomName) {
    cache.set(senderName, { ...entry, displayName: senderName });
  }

  saveCache(cache);
}

export function renameRoom(
  identifier: string,
  newName: string,
  cache: RoomCache
): RoomCacheEntry | null {
  const chatId = resolveRoom(identifier, cache);
  if (!chatId) return null;

  const keysToRemove: string[] = [];
  let existingEntry: RoomCacheEntry | null = null;
  for (const [key, entry] of cache) {
    if (entry.chatId === chatId) {
      keysToRemove.push(key);
      existingEntry = entry;
    }
  }

  if (!existingEntry) return null;

  for (const key of keysToRemove) {
    cache.delete(key);
  }

  const updated: RoomCacheEntry = {
    ...existingEntry,
    displayName: newName,
    customName: newName,
  };

  cache.set(String(updated.shortId), updated);
  cache.set(newName, updated);
  cache.set(chatId, updated);

  saveCache(cache);
  return updated;
}
