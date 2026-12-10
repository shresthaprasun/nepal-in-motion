import { jsonResponse, readJsonBody, SITE_ID_PATTERN } from "../http.ts";

const DEFAULT_VOTE_BASELINES: Record<string, number> = {
  boudhanath: 142,
  swayambhunath: 118,
  patan: 96,
  bhaktapur: 84
};

const voteCounts = new Map<string, number>(
  Object.entries(DEFAULT_VOTE_BASELINES)
);

export function resetInMemoryStateForTests(): void {
  voteCounts.clear();
  for (const [k, v] of Object.entries(DEFAULT_VOTE_BASELINES)) {
    voteCounts.set(k, v);
  }
}

export function handleGetVotes(): Response {
  const counts: Record<string, number> = {};
  for (const [k, v] of voteCounts.entries()) {
    counts[k] = v;
  }
  return jsonResponse({ counts });
}

export async function handlePostVote(request: Request): Promise<Response> {
  const body = await readJsonBody(request);
  if (!body) {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }
  const siteId = typeof body.siteId === "string" ? body.siteId.trim() : "";
  if (
    !siteId ||
    !SITE_ID_PATTERN.test(siteId) ||
    !Object.prototype.hasOwnProperty.call(DEFAULT_VOTE_BASELINES, siteId)
  ) {
    return jsonResponse({ error: "Invalid siteId" }, 400);
  }
  const current = voteCounts.get(siteId) ?? DEFAULT_VOTE_BASELINES[siteId];
  const next = current + 1;
  voteCounts.set(siteId, next);
  return jsonResponse({
    siteId,
    votes: next,
    recorded: true
  });
}
