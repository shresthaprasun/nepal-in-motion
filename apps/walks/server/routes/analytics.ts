import { FUNNEL_EVENTS } from "@nepal-in-motion/shared";
import {
  jsonResponse,
  readJsonBody,
  sanitizeOptionalRef,
  SITE_ID_PATTERN
} from "../http.ts";

const ALLOWED_EVENTS = new Set<string>(FUNNEL_EVENTS);

export async function handlePostEvent(request: Request): Promise<Response> {
  const body = await readJsonBody(request);
  if (!body) {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }
  const eventName = typeof body.event === "string" ? body.event.trim() : "";
  const siteId = typeof body.siteId === "string" ? body.siteId.trim() : "";
  if (
    !ALLOWED_EVENTS.has(eventName) ||
    !siteId ||
    !SITE_ID_PATTERN.test(siteId)
  ) {
    return jsonResponse({ error: "Invalid analytics event payload" }, 400);
  }
  const stopId =
    typeof body.stopId === "string" && /^[a-z0-9-]+$/i.test(body.stopId.trim())
      ? body.stopId.trim()
      : undefined;
  const ref = sanitizeOptionalRef(body.ref);
  console.info(
    JSON.stringify({
      type: "funnel_event",
      event: eventName,
      siteId,
      ...(stopId ? { stopId } : {}),
      ...(ref ? { ref } : {})
    })
  );
  return jsonResponse({ recorded: true }, 202);
}
