import { handleApiRequest } from "../../../../server/handlers.ts";

export const dynamic = "force-dynamic";

async function dispatch(request: Request): Promise<Response> {
  return handleApiRequest(request, process.env);
}

export const GET = dispatch;
export const POST = dispatch;
export const PUT = dispatch;
export const PATCH = dispatch;
export const DELETE = dispatch;
