import { handleApiRequest, type ApiEnv } from "../../server/handlers.ts";

interface PagesFunctionContext {
  request: Request;
  env: ApiEnv;
}

export async function onRequest(context: PagesFunctionContext): Promise<Response> {
  return handleApiRequest(context.request, context.env);
}
