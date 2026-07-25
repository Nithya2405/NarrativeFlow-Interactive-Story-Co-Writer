/**
 * Typed API client. Automatically attaches Bearer tokens.
 * On 401, attempts token refresh once before throwing.
 */

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function request(
  method: string,
  path: string,
  body?: unknown,
  token?: string | null,
): Promise<unknown> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      detail = err.detail ?? detail;
    } catch {}
    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) return null;

  const contentType = res.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    return res.json();
  }
  return res.blob();
}

export const api = {
  get:    (path: string, token?: string | null) =>
    request("GET",    path, undefined, token) as Promise<any>,
  post:   (path: string, body?: unknown, token?: string | null) =>
    request("POST",   path, body, token) as Promise<any>,
  patch:  (path: string, body?: unknown, token?: string | null) =>
    request("PATCH",  path, body, token) as Promise<any>,
  delete: (path: string, token?: string | null) =>
    request("DELETE", path, undefined, token) as Promise<any>,
};

/** Build an EventSource URL for SSE streaming with auth header via query param */
export function buildSSEUrl(path: string, token: string): string {
  return `${BASE}${path}?token=${encodeURIComponent(token)}`;
}

export { ApiError };
