import type { Message, ChatRoom, SyncEvent } from "../models/types.ts";

function padRight(s: string, len: number): string {
  return s.length >= len ? s : s + " ".repeat(len - s.length);
}

export function formatTable(headers: string[], rows: string[][]): string {
  if (rows.length === 0) return "No results.";

  const colWidths = headers.map((h, i) =>
    Math.max(
      h.length,
      ...rows.map((r) => (r[i] ?? "").length)
    )
  );

  const headerLine = headers
    .map((h, i) => padRight(h, colWidths[i]!))
    .join("  ");
  const separator = colWidths.map((w) => "─".repeat(w)).join("  ");
  const dataLines = rows.map((r) =>
    r.map((cell, i) => padRight(cell ?? "", colWidths[i]!)).join("  ")
  );

  return [headerLine, separator, ...dataLines].join("\n");
}

export function formatTimestamp(epochSeconds: string): string {
  const ms = Number(epochSeconds) * 1000;
  const d = new Date(ms);
  return d.toLocaleTimeString("en-US", { hour12: false });
}

export function formatMessages(messages: Message[]): string {
  if (messages.length === 0) return "No messages.";

  return messages
    .map((m) => {
      const time = formatTimestamp(
        String(Math.floor(m.createdAt.getTime() / 1000))
      );
      const sender = m.isFromMe ? "You" : m.userName;
      const text = m.text ?? `[${m.type}]`;
      return `[${time}] ${sender}: ${text}`;
    })
    .join("\n");
}

export function formatChatRooms(rooms: ChatRoom[]): string {
  if (rooms.length === 0) return "No chat rooms found.";

  const headers = ["#", "Name", "Type", "Members", "Unread"];
  const rows = rooms.map((r) => [
    String(r.shortId),
    r.displayName,
    r.type,
    String(r.memberCount),
    String(r.unreadCount),
  ]);
  return formatTable(headers, rows);
}

export function formatSyncEvent(event: SyncEvent): string {
  const time = new Date().toLocaleTimeString("en-US", { hour12: false });
  const sender = event.sender;
  const text = event.json.message ?? event.msg;
  return `[${time}] ${sender}: ${text}`;
}

export function output(data: unknown, formatted: string, jsonMode: boolean): void {
  if (jsonMode) {
    console.log(JSON.stringify(data, null, 2));
  } else {
    console.log(formatted);
  }
}
