<div align="center">

# ⚙️ iriscli

**CLI for KakaoTalk via Iris**

A command-line interface for controlling KakaoTalk through an Android device running Iris. List chats, read messages, send texts, and stream real-time events — all from your terminal.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)
[![Bun](https://img.shields.io/badge/runtime-Bun-000?style=flat-square&logo=bun)](https://bun.sh)

</div>

## Built with ♡ by [BoxxCat](https://www.boxx.cat)

iriscli is an open-source project sponsored by **[BoxxCat](https://www.boxx.cat)** — a multi-platform AI chatbot for smarter chatrooms.

Summaries, YouTube breakdowns, moderation tools, mentions management, and community analysis — without storing your data on a server.

[Get started for FREE →](https://www.boxx.cat)

---

## Features

- **`status`** — Check Iris connection health and config
- **`chats`** — List all KakaoTalk chat rooms with short IDs (DMs, groups, open chats, memos)
- **`messages`** — Read recent messages from any chat room
- **`send`** — Send text messages to a chat room
- **`sync`** — Stream real-time messages via WebSocket
- **`rename`** — Rename chat rooms locally (persists across refreshes)

Rooms get short numeric IDs (`0`, `1`, `2`, ...) you can use anywhere instead of names. Room names are resolved automatically from a local cache — use `3` or `"MY_CHAT_ROOM"` instead of memorizing chat IDs.

## Prerequisites

- [Bun](https://bun.sh) v1.3+
- An Android device running Iris
- Network access to the Iris HTTP/WebSocket endpoint

## Install

```bash
git clone https://github.com/shanefully-done/iriscli.git
cd iriscli
bun install
```

## Build

```bash
bun run build
```

Produces a standalone `iriscli` binary.

## Configuration

Create a config file at `~/.config/iriscli/config.toml`:

```toml
# Iris server URL (required)
host = "http://127.0.0.1:5555"

# Default room for send command (optional)
# room = "MY_CHAT_ROOM"

# Output format: "json" or "table" (optional, default: table)
# default_format = "table"
```

Or use the `--config` flag to point to a custom path.

## Usage

```bash
# Check connection
bun run dev status

# List all chat rooms
bun run dev chats

# List with fresh cache
bun run dev chats --refresh

# Read last 20 messages from a room
bun run dev messages --room "MY_CHAT_ROOM"

# Read using short ID
bun run dev messages --room 3

# Read 50 messages
bun run dev messages --room "MY_CHAT_ROOM" --limit 50

# Send a message
bun run dev send "Hello from iriscli!" --room "MY_CHAT_ROOM"

# Send using short ID
bun run dev send "Hello!" --room 0

# Send using default room from config
bun run dev send "Hello!"

# Rename a room (local only, survives cache refresh)
bun run dev rename 0 "Alice DM"

# Stream real-time messages
bun run dev sync

# Stream messages from a specific room
bun run dev sync --room "MY_CHAT_ROOM"
```

All commands support `--json` for machine-readable output and `--host` to override the configured Iris endpoint.

### Using the compiled binary

```bash
bun run build
./iriscli status
./iriscli chats
./iriscli messages --room "MY_CHAT_ROOM" --limit 10
```

## How It Works

iriscli is a stateless HTTP/WebSocket client. It communicates exclusively with a single Iris instance — no direct database access, no ADB, no device management.

```
┌─────────────┐    HTTP/WS     ┌──────┐    Android     ┌───────────┐
│   iriscli   │ ─────────────► │ Iris │ ─────────────► │ KakaoTalk │
│  (terminal) │ ◄───────────── │      │ ◄───────────── │           │
└─────────────┘                └──────┘                └───────────┘
```

Room names are cached locally at `~/.config/iriscli/rooms.json` and resolved by chat room type (DirectChat, MultiChat, OM, OD, PlusChat, MemoChat). Each room gets a stable short ID (`0`, `1`, `2`, ...) that can be used with any `--room` flag. Renames persist across cache refreshes. Use `--refresh` to rebuild the cache.

## Project Structure

```
src/
├── index.ts              # CLI entry point (commander)
├── commands/
│   ├── status.ts         # Connection status
│   ├── chats.ts          # List chat rooms
│   ├── messages.ts       # Read messages
│   ├── send.ts           # Send messages
│   ├── rename.ts         # Rename rooms (local)
│   └── sync.ts           # WebSocket stream
├── config/
│   └── loader.ts         # TOML config parser
├── iris/
│   ├── client.ts         # Iris HTTP/WS client
│   └── types.ts          # Iris API types
├── models/
│   └── types.ts          # Domain types
├── rooms/
│   └── cache.ts          # Room name ↔ chat_id cache
└── output/
    └── formatter.ts      # Table/JSON output formatting
```

## Disclaimer

> **This project is not affiliated with, endorsed by, or associated with Kakao Corp. in any way.**
>
> "KakaoTalk" and "카카오톡" are trademarks of Kakao Corp. This tool is an independent, unofficial project.
>
> **What this tool does:**
> - Reads the KakaoTalk local database on your Android Iris deployment (read-only, never modifies it)
> - Automates the native KakaoTalk Android client via standard Android Intent APIs
>
> **What this tool does NOT do:**
> - Does not reverse-engineer or reimplement the KakaoTalk protocol (LOCO)
> - Does not call any Kakao APIs or servers
> - Does not decompile or modify the KakaoTalk application
> - Does not bypass any authentication or security mechanisms
>
> This tool accesses only your own data stored locally on your Android Iris deployment. Use responsibly and at your own risk. The authors are not responsible for any consequences of using this software, including but not limited to account restrictions by Kakao.

## Credits

Inspired by [kakaocli](https://github.com/silver-flight-group/kakaocli). Powered by [Iris](https://github.com/dolidolih/Iris).

## License

[MIT](LICENSE)
