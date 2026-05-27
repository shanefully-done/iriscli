import type {
  IrisQueryRequest,
  IrisQueryResponse,
  IrisReplyRequest,
  IrisReplyResponse,
  IrisConfigResponse,
  IrisTokensResponse,
} from "./types.ts";

const TIMEOUT_MS = 10_000;

export class IrisClient {
  constructor(private baseUrl: string) {}

  private url(path: string): string {
    return `${this.baseUrl}${path}`;
  }

  async query(sql: string, bind?: string[]): Promise<IrisQueryResponse> {
    const body: IrisQueryRequest = { query: sql };
    if (bind && bind.length > 0) body.bind = bind;

    const res = await fetch(this.url("/query"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      throw new Error(`Iris /query returned HTTP ${res.status}`);
    }
    return (await res.json()) as IrisQueryResponse;
  }

  async reply(room: string, text: string): Promise<IrisReplyResponse> {
    const body: IrisReplyRequest = { type: "text", room, data: text };

    const res = await fetch(this.url("/reply"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      throw new Error(`Iris /reply returned HTTP ${res.status}`);
    }
    return (await res.json()) as IrisReplyResponse;
  }

  async getConfig(): Promise<IrisConfigResponse> {
    const res = await fetch(this.url("/config"), {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      throw new Error(`Iris /config returned HTTP ${res.status}`);
    }
    return (await res.json()) as IrisConfigResponse;
  }

  async getTokens(): Promise<IrisTokensResponse> {
    const res = await fetch(this.url("/aot"), {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      throw new Error(`Iris /aot returned HTTP ${res.status}`);
    }
    return (await res.json()) as IrisTokensResponse;
  }

  get wsUrl(): string {
    return this.baseUrl.replace(/^http/, "ws") + "/ws";
  }
}
