// The one HTTP client of the app. Every features/*/api file calls the backend through apiFetch.
// It serializes the body and the query string, and turns error payloads into ApiError.

import { env } from "@/config/env";
import { ApiError, ErrorCode, type ApiErrorPayload } from "@/lib/api-error";

export type ApiFetchOptions = Omit<RequestInit, "body"> & {
  // Plain object body, sent as JSON.
  json?: unknown;
  // Query string values. undefined, null and "" are skipped.
  params?: Record<string, string | number | boolean | null | undefined>;
};

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { json, params, headers, ...init } = options;

  const finalHeaders = new Headers(headers);
  finalHeaders.set("Accept", "application/json");
  if (json !== undefined) finalHeaders.set("Content-Type", "application/json");

  const res = await fetch(apiUrl(path, params), {
    ...init,
    headers: finalHeaders,
    body: json === undefined ? undefined : JSON.stringify(json),
  });

  if (!res.ok) throw await toApiError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// The full URL of a backend path: for apiFetch, and for the one thing that is not a fetch (the live event stream).
export function apiUrl(path: string, params?: ApiFetchOptions["params"]): string {
  return `${env.apiUrl}${path}${buildQuery(params)}`;
}

// "?a=1&b=2" from a params object, skipping empty values.
function buildQuery(params: ApiFetchOptions["params"]): string {
  if (!params) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

async function toApiError(res: Response): Promise<ApiError> {
  try {
    const payload = (await res.json()) as Partial<ApiErrorPayload>;
    if (typeof payload?.errorCode === "number") {
      return new ApiError({
        status: payload.status ?? res.status,
        errorCode: payload.errorCode,
        message: payload.message ?? res.statusText,
        errorDetails: payload.errorDetails ?? null,
      });
    }
  } catch {
    // The body was not JSON. Fall through to the generic error.
  }
  return new ApiError({
    status: res.status,
    errorCode: ErrorCode.UNKNOWN_ERROR,
    message: res.statusText || "Unknown error",
    errorDetails: null,
  });
}
