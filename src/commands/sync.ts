import type { Command } from "commander";
import { IrisClient } from "../iris/client.ts";
import { loadConfig } from "../config/loader.ts";
import { getOrBuildCache, resolveRoom, updateCacheFromEvent } from "../rooms/cache.ts";
import { formatSyncEvent, output } from "../output/formatter.ts";
import type { SyncEvent } from "../models/types.ts";

export function registerSyncCommand(program: Command) {
  program
    .command("sync")
    .description("Stream real-time messages from Iris")
    .option("--room <name>", "Filter to a specific room name or chat ID")
    .action(async (opts: { room?: string }) => {
      const config = loadConfig(program.opts());
      const client = new IrisClient(config.host);

      let filterChatId: string | null = null;
      if (opts.room) {
        try {
          const cache = await getOrBuildCache(client);
          filterChatId = resolveRoom(opts.room, cache);
          if (!filterChatId) {
            console.error(
              `Error: Room "${opts.room}" not found. Run "iriscli chats" to refresh cache.`
            );
            process.exit(1);
          }
        } catch (e) {
          console.error(
            `Error building room cache: ${e instanceof Error ? e.message : String(e)}`
          );
          process.exit(1);
        }
      }

      const ws = new WebSocket(client.wsUrl);

      ws.addEventListener("open", () => {
        if (!config.jsonMode) {
          console.log(
            `Connected to Iris at ${config.host}. Streaming messages... (Ctrl+C to stop)`
          );
        }
      });

      ws.addEventListener("message", (event) => {
        try {
          const data = JSON.parse(String(event.data)) as SyncEvent;
          if (!data.json) return;

          if (filterChatId && data.json.chat_id !== filterChatId) return;

          if (data.room && data.json.chat_id) {
            updateCacheFromEvent(data.room, data.json.chat_id, data.sender);
          }

          output(data, formatSyncEvent(data), config.jsonMode);
        } catch {
          // skip non-JSON messages
        }
      });

      ws.addEventListener("error", (event) => {
        console.error(
          `WebSocket error: ${String(event)}`
        );
        process.exit(1);
      });

      ws.addEventListener("close", () => {
        if (!config.jsonMode) {
          console.log("Disconnected from Iris.");
        }
        process.exit(0);
      });

      process.on("SIGINT", () => {
        ws.close();
      });
    });
}
