import * as TOML from "smol-toml";
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import type { AppConfig } from "../models/types.ts";

const DEFAULT_CONFIG_DIR = path.join(os.homedir(), ".config", "iriscli");
const DEFAULT_CONFIG_PATH = path.join(DEFAULT_CONFIG_DIR, "config.toml");

interface TomlConfig {
  host?: string;
  room?: string;
  default_format?: string;
}

interface CliArgs {
  host?: string;
  config?: string;
  json?: boolean;
}

function readTomlConfig(configPath: string): TomlConfig {
  try {
    const raw = fs.readFileSync(configPath, "utf-8");
    return TOML.parse(raw) as unknown as TomlConfig;
  } catch {
    return {};
  }
}

export function loadConfig(cliArgs: CliArgs): AppConfig {
  const configPath = cliArgs.config ?? DEFAULT_CONFIG_PATH;
  const toml = readTomlConfig(configPath);

  const host = cliArgs.host ?? toml.host;
  if (!host) {
    console.error(
      "Error: No Iris host configured. Use --host or set 'host' in config.toml"
    );
    process.exit(1);
  }

  const normalizedHost = host.replace(/\/+$/, "");

  return {
    host: normalizedHost,
    room: toml.room,
    defaultFormat:
      (toml.default_format as "json" | "table" | undefined) ?? undefined,
    jsonMode: cliArgs.json ?? toml.default_format === "json",
  };
}

export function getConfigDir(): string {
  return DEFAULT_CONFIG_DIR;
}
