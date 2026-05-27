import { Command } from "commander";
import { registerStatusCommand } from "./commands/status.ts";
import { registerChatsCommand } from "./commands/chats.ts";
import { registerMessagesCommand } from "./commands/messages.ts";
import { registerSendCommand } from "./commands/send.ts";
import { registerSyncCommand } from "./commands/sync.ts";
import { registerRenameCommand } from "./commands/rename.ts";

const program = new Command();

program
  .name("iriscli")
  .description("CLI for KakaoTalk via Iris (Android)")
  .version("0.1.0")
  .option("--host <url>", "Iris server URL")
  .option("--config <path>", "Path to config file")
  .option("--json", "Output as JSON");

registerStatusCommand(program);
registerChatsCommand(program);
registerMessagesCommand(program);
registerSendCommand(program);
registerSyncCommand(program);
registerRenameCommand(program);

program.parse();
