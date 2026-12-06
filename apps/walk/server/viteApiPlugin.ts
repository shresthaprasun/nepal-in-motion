import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin, PreviewServer, ViteDevServer } from "vite";
import { handleApiRequest } from "./handlers.ts";

async function readNodeRequestBody(req: IncomingMessage): Promise<Uint8Array | undefined> {
  if (req.method === "GET" || req.method === "HEAD") {
    return undefined;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return chunks.length > 0 ? Buffer.concat(chunks) : undefined;
}

function attachApiMiddleware(
  middlewares: ViteDevServer["middlewares"] | PreviewServer["middlewares"]
): void {
  middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
    const reqUrl = req.url ?? "/";
    if (!reqUrl.startsWith("/api/") && reqUrl !== "/api") {
      next();
      return;
    }

    try {
      const host = req.headers.host ?? "127.0.0.1";
      const protocol =
        (req.headers["x-forwarded-proto"] as string | undefined) ?? "http";
      const fullUrl = `${protocol}://${host}${reqUrl}`;

      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (Array.isArray(value)) {
          for (const item of value) {
            headers.append(key, item);
          }
        } else if (typeof value === "string") {
          headers.set(key, value);
        }
      }

      const bodyBytes = await readNodeRequestBody(req);
      const webRequest = new Request(fullUrl, {
        method: req.method ?? "GET",
        headers,
        body: bodyBytes ? Buffer.from(bodyBytes) : undefined
      });

      const webResponse = await handleApiRequest(webRequest, process.env);
      res.statusCode = webResponse.status;
      webResponse.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });
      const outBuffer = Buffer.from(await webResponse.arrayBuffer());
      res.end(outBuffer);
    } catch (err) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(
        JSON.stringify({
          error: "Internal API error",
          message: err instanceof Error ? err.message : String(err)
        })
      );
    }
  });
}

export function viteApiPlugin(): Plugin {
  return {
    name: "nepal-walk-api-middleware",
    configureServer(server) {
      attachApiMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachApiMiddleware(server.middlewares);
    }
  };
}
