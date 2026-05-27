import type { Command } from "commander";
import { IrisClient } from "../iris/client.ts";
import { loadConfig } from "../config/loader.ts";
import { getOrBuildCache, buildCache, getUniqueRooms } from "../rooms/cache.ts";
import { formatChatRooms, output } from "../output/formatter.ts";
import type { ChatRoom } from "../models/types.ts";

export function registerChatsCommand(program: Command) {
  program
    .command("chats")
    .description("List all chat rooms")
    .option("--refresh", "Force refresh room cache")
    .action(async (opts: { refresh?: boolean }) => {
      const config = loadConfig(program.opts());
      const client = new IrisClient(config.host);

      try {
        const cache = opts.refresh
          ? await buildCache(client)
          : await getOrBuildCache(client);

        const res = await client.query(
          "SELECT id, active_members_count, unread_count, last_updated_at FROM chat_rooms"
        );

        const roomMeta = new Map<string, { members: number; unread: number; lastAt: Date | null }>();
        if (res.data) {
          for (const row of res.data) {
            const id = row.id ?? "";
            roomMeta.set(id, {
              members: parseInt(row.active_members_count ?? "0", 10) || 0,
              unread: parseInt(row.unread_count ?? "0", 10) || 0,
              lastAt: row.last_updated_at
                ? new Date(Number(row.last_updated_at) * 1000)
                : null,
            });
          }
        }

        const uniqueRooms = getUniqueRooms(cache);

        const rooms: ChatRoom[] = uniqueRooms.map((entry) => {
          const meta = roomMeta.get(entry.chatId);
          return {
            id: entry.chatId,
            shortId: entry.shortId,
            type: entry.type,
            displayName: entry.displayName,
            memberCount: meta?.members ?? 0,
            unreadCount: meta?.unread ?? 0,
            lastMessageAt: meta?.lastAt ?? null,
          };
        });

        output(rooms, formatChatRooms(rooms), config.jsonMode);
      } catch (e) {
        console.error(
          `Error: ${e instanceof Error ? e.message : String(e)}`
        );
        process.exit(1);
      }
    });
}
