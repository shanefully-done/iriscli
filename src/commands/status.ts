import type { Command } from "commander";
import { IrisClient } from "../iris/client.ts";
import { loadConfig } from "../config/loader.ts";
import { output } from "../output/formatter.ts";

export function registerStatusCommand(program: Command) {
  program
    .command("status")
    .description("Show Iris connection status and config")
    .action(async () => {
      const config = loadConfig(program.opts());
      const client = new IrisClient(config.host);

      try {
        const irisConfig = await client.getConfig();
        output(
          { host: config.host, connected: true, ...irisConfig },
          formatStatus(config.host, irisConfig),
          config.jsonMode
        );
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        output(
          { host: config.host, connected: false, error: msg },
          `Host: ${config.host}\nStatus: disconnected (${msg})`,
          config.jsonMode
        );
        process.exit(1);
      }
    });
}

function formatStatus(
  host: string,
  config: Record<string, unknown>
): string {
  const lines = [`Host: ${host}`, "Status: connected"];
  for (const [key, value] of Object.entries(config)) {
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      lines.push(`${key}: ${value}`);
    }
  }
  return lines.join("\n");
}
