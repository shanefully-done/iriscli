import type { Command } from "commander";
import { IrisClient } from "../iris/client.ts";
import { loadConfig } from "../config/loader.ts";
import { getOrBuildCache, resolveRoom } from "../rooms/cache.ts";
import { output } from "../output/formatter.ts";

export function registerSendCommand(program: Command) {
  program
    .command("send")
    .description("Send a text message to a chat room")
    .argument("<text>", "Message text to send")
    .option("--room <name>", "Room name or chat ID (overrides config default)")
    .action(
      async (text: string, opts: { room?: string }) => {
        const config = loadConfig(program.opts());
        const client = new IrisClient(config.host);

        const roomName = opts.room ?? config.room;
        if (!roomName) {
          console.error(
            'Error: No room specified. Use --room or set "room" in config.'
          );
          process.exit(1);
        }

        try {
          const cache = await getOrBuildCache(client);
          const chatId = resolveRoom(roomName, cache);
          if (!chatId) {
            console.error(
              `Error: Room "${roomName}" not found. Run "iriscli chats" to refresh cache.`
            );
            process.exit(1);
          }

          const res = await client.reply(chatId, text);
          const success = res.status !== false;

          output(
            { sent: success, room: roomName, chatId, text },
            success
              ? `Message sent to ${roomName}.`
              : `Failed to send: ${res.message ?? "unknown error"}`,
            config.jsonMode
          );
        } catch (e) {
          console.error(
            `Error: ${e instanceof Error ? e.message : String(e)}`
          );
          process.exit(1);
        }
      }
    );
}
