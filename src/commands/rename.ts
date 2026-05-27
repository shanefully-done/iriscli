import type { Command } from "commander";
import { loadConfig } from "../config/loader.ts";
import { IrisClient } from "../iris/client.ts";
import { getOrBuildCache, resolveRoom, renameRoom } from "../rooms/cache.ts";
import { output } from "../output/formatter.ts";

export function registerRenameCommand(program: Command) {
  program
    .command("rename")
    .description("Rename a chat room (local only)")
    .argument("<room>", "Room short ID, name, or chat ID")
    .argument("<name>", "New display name")
    .action(async (room: string, newName: string) => {
      const config = loadConfig(program.opts());
      const client = new IrisClient(config.host);

      try {
        const cache = await getOrBuildCache(client);

        const chatId = resolveRoom(room, cache);
        if (!chatId) {
          console.error(
            `Error: Room "${room}" not found. Run "iriscli chats" to see available rooms.`
          );
          process.exit(1);
        }

        const result = renameRoom(room, newName, cache);
        if (!result) {
          console.error(`Error: Failed to rename room "${room}".`);
          process.exit(1);
        }

        output(
          { shortId: result.shortId, chatId: result.chatId, oldName: room, newName: result.displayName },
          `Room #${result.shortId} renamed to "${result.displayName}".`,
          config.jsonMode
        );
      } catch (e) {
        console.error(
          `Error: ${e instanceof Error ? e.message : String(e)}`
        );
        process.exit(1);
      }
    });
}
