import { Router, type Request, type Response } from "express";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpServer } from "../lib/mcpServer";
import { baseUrl, bearerEditor } from "../lib/mcpOAuth";

const router = Router();

// Stateless MCP over Streamable HTTP: a fresh server + transport per request,
// bound to the editor behind the bearer token (no session store, so it suits
// Vercel's serverless functions).
async function handle(req: Request, res: Response): Promise<void> {
  const header = req.headers.authorization ?? "";
  const email = bearerEditor(header.startsWith("Bearer ") ? header.slice(7) : "");
  if (!email) {
    // Point the client at the resource metadata so Claude's connector can
    // discover the OAuth server and start the sign-in.
    res.setHeader(
      "WWW-Authenticate",
      `Bearer resource_metadata="${baseUrl(req)}/.well-known/oauth-protected-resource"`,
    );
    res.status(401).json({ jsonrpc: "2.0", error: { code: -32001, message: "Unauthorized" }, id: null });
    return;
  }

  const server = createMcpServer(email, baseUrl(req));
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => {
    void transport.close();
    void server.close();
  });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}

router.post("/", (req, res, next) => {
  handle(req, res).catch(next);
});

// GET/DELETE aren't used in stateless mode; answer per the MCP spec.
router.all("/", (_req, res) => {
  res.status(405).json({ jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed" }, id: null });
});

export default router;
