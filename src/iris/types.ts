export interface IrisQueryRequest {
  query: string;
  bind?: string[];
}

export interface IrisQueryResponse {
  status?: boolean;
  data?: Record<string, string | null>[];
  message?: string;
}

export interface IrisReplyRequest {
  type: string;
  room: string;
  data: string;
}

export interface IrisReplyResponse {
  status?: boolean;
  message?: string;
}

export interface IrisConfigResponse {
  [key: string]: unknown;
}

export interface IrisTokensResponse {
  [key: string]: unknown;
}
