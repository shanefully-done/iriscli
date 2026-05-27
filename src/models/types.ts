export interface ChatRoom {
  id: string;
  shortId: number;
  type: string;
  displayName: string;
  memberCount: number;
  unreadCount: number;
  lastMessageAt: Date | null;
}

export interface Message {
  id: string;
  chatId: string;
  userId: string;
  userName: string;
  text: string | null;
  type: string;
  createdAt: Date;
  isFromMe: boolean;
}

/** Raw row from Iris /query endpoint */
export type IrisQueryRow = Record<string, string | null>;

/** Room cache entry */
export interface RoomCacheEntry {
  chatId: string;
  displayName: string;
  type: string;
  shortId: number;
  customName?: string;
}

/** Map of displayName → cache entry */
export type RoomCache = Map<string, RoomCacheEntry>;

/** Merged config from CLI args + TOML file */
export interface AppConfig {
  host: string;
  room?: string;
  defaultFormat?: "json" | "table";
  jsonMode: boolean;
}

/** Sync event from Iris WebSocket */
export interface SyncEvent {
  msg: string;
  room: string;
  sender: string;
  json: {
    _id: string;
    chat_id: string;
    user_id: string;
    message: string;
    attachment: string | null;
    v: string;
    [key: string]: unknown;
  };
}
