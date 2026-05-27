import type { Command } from "commander";
import { IrisClient } from "../iris/client.ts";
import { loadConfig } from "../config/loader.ts";
import { getOrBuildCache, resolveRoom } from "../rooms/cache.ts";
import { formatMessages, output } from "../output/formatter.ts";
import type { Message } from "../models/types.ts";

export function registerMessagesCommand(program: Command) {
  program
    .command("messages")
    .description("Show messages from a chat room")
    .requiredOption("--room <name>", "Room name or chat ID")
    .option("--limit <n>", "Number of messages to show", "20")
    .action(async (opts: { room: string; limit: string }) => {
      const config = loadConfig(program.opts());
      const client = new IrisClient(config.host);

      try {
        const cache = await getOrBuildCache(client);
        const chatId = resolveRoom(opts.room, cache);
        if (!chatId) {
          console.error(
            `Error: Room "${opts.room}" not found. Run "iriscli chats" to refresh cache.`
          );
          process.exit(1);
        }

        const limit = parseInt(opts.limit, 10) || 20;
        const res = await client.query(
          "SELECT * FROM chat_logs WHERE chat_id = ? ORDER BY _id DESC LIMIT ?",
          [chatId, String(limit)]
        );

        if (!res.data || res.data.length === 0) {
          output([], "No messages found.", config.jsonMode);
          return;
        }

        const messages: Message[] = res.data
          .map((row) => parseMessage(row))
          .reverse();

        output(messages, formatMessages(messages), config.jsonMode);
      } catch (e) {
        console.error(
          `Error: ${e instanceof Error ? e.message : String(e)}`
        );
        process.exit(1);
      }
    });
}

function parseMessage(row: Record<string, string | null>): Message {
  const vJson = parseJsonSafe(row.v ?? "{}");
  const isMine =
    vJson?.isMine === true ||
    vJson?.isMine === "true";

  return {
    id: row.id ?? row._id ?? "",
    chatId: row.chat_id ?? "",
    userId: row.user_id ?? "",
    userName: row.user_name ?? "",
    text: row.message ?? null,
    type: row.type ?? "0",
    createdAt: row.created_at
      ? new Date(Number(row.created_at) * 1000)
      : new Date(),
    isFromMe: isMine,
  };
}

function parseJsonSafe(s: string): Record<string, unknown> | null {
  try {
    return JSON.parse(s) as Record<string, unknown>;
  } catch {
    return null;
  }
}
