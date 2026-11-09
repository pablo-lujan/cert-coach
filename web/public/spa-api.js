/**
 * JSON-over-HTTP helper for the console.
 *
 * The page is same-origin and cookie-authenticated, so this only has to handle
 * the three statuses the server actually uses: 401 (expired token), 409 (state
 * moved on, so reload) and everything else.
 */
import { showNotice } from "./spa-ui.js";

export async function api(path, body) {
  const res = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    credentials: "same-origin",
    headers: body === undefined ? {} : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = {};
  try { data = await res.json(); } catch { /* non-json */ }
  if (!res.ok) {
    if (res.status === 401) showNotice("Session expired. Reopen the token URL printed by the server.");
    throw new HttpError(data.error || `HTTP ${res.status}`, res.status);
  }
  return data;
}

/** Error carrying the HTTP status so callers can react to 409 specifically. */
export class HttpError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}
