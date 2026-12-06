import { Router, type Express, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import { isEditorEmail, readSession } from "../lib/auth";
import {
  baseUrl,
  createAuthCode,
  exchangeCode,
  formActionSources,
  isAllowedRedirect,
  newClientId,
  refreshTokens,
  signConsent,
  verifyConsent,
} from "../lib/mcpOAuth";
import { SITE_NAME } from "@shared/share";

// OAuth 2.0 endpoints for the Claude connector, mounted at /oauth/mcp, plus the
// discovery documents at the site root. Only EDITOR_EMAILS can connect.
const router = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

/** The signed-in editor's email, or null (signed out, or signed in as a viewer). */
function editorEmail(req: Request): string | null {
  const user = readSession(req);
  return user && user.role === "editor" && isEditorEmail(user.email) ? user.email : null;
}

// POST /oauth/mcp/register — Dynamic Client Registration (RFC 7591). Echo the
// submitted metadata back: Claude rejects a response that doesn't reflect its
// redirect_uris.
router.post("/register", limiter, (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  res.status(201).json({
    client_id: newClientId(),
    client_id_issued_at: Math.floor(Date.now() / 1000),
    token_endpoint_auth_method: "none",
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    redirect_uris: Array.isArray(body.redirect_uris) ? body.redirect_uris : [],
    client_name: typeof body.client_name === "string" ? body.client_name : "MCP Client",
    scope: "mcp",
  });
});

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

const PAGE_STYLE = `body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F4EBD9;color:#22293A;font:16px/1.5 system-ui,sans-serif;padding:16px}
.card{max-width:420px;width:100%;background:#FFFDF8;border:1px solid #E3D9C2;border-radius:14px;padding:24px;box-shadow:0 8px 24px rgba(34,41,58,.08)}
h1{font:600 22px/1.3 Georgia,serif;color:#1C2E50;margin:0 0 8px}p{color:#707788;margin:0 0 16px}
.row{display:flex;gap:12px}button{flex:1;border:0;border-radius:999px;padding:10px 14px;font-weight:600;font-size:15px;cursor:pointer}
.allow{background:#1C2E50;color:#FFFDF8}.deny{background:#E3D9C2;color:#22293A}`;

function htmlPage(title: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title><style>${PAGE_STYLE}</style></head>
<body><div class="card">${body}</div></body></html>`;
}

function consentPage(email: string, host: string, consent: string): string {
  return htmlPage(
    "Connect Claude",
    `<form method="post" action="/oauth/mcp/authorize">
<h1>Connect Claude to ${escapeHtml(SITE_NAME)}?</h1>
<p>Signed in as <strong>${escapeHtml(email)}</strong>. Claude (${escapeHtml(host)}) will be able to read the cookbook and add and edit recipes and photos as you. It can't delete recipes.</p>
<input type="hidden" name="consent" value="${escapeHtml(consent)}">
<div class="row"><button class="deny" name="decision" value="deny">Cancel</button>
<button class="allow" name="decision" value="allow" autofocus>Allow</button></div>
</form>`,
  );
}

// GET /oauth/mcp/authorize — the signed-in editor reviews the request. A
// signed-out visitor signs in with Google on /admin and comes back here.
router.get("/authorize", (req: Request, res: Response) => {
  const redirectUri = String(req.query.redirect_uri ?? "");
  const codeChallenge = typeof req.query.code_challenge === "string" ? req.query.code_challenge : "";
  if (!isAllowedRedirect(redirectUri)) {
    res.status(400).json({ error: "invalid_request", error_description: "redirect_uri not allowed" });
    return;
  }
  if (!codeChallenge || req.query.code_challenge_method !== "S256") {
    res.status(400).json({ error: "invalid_request", error_description: "PKCE (S256) is required" });
    return;
  }

  const user = readSession(req);
  if (!user) {
    res.redirect(`/admin?next=${encodeURIComponent(req.originalUrl)}`);
    return;
  }
  const email = editorEmail(req);
  if (!email) {
    res
      .status(403)
      .type("html")
      .send(
        htmlPage(
          "Editors only",
          `<h1>Only Tyler and Sarah can connect Claude</h1><p>You're signed in as <strong>${escapeHtml(user.email)}</strong>, which can browse the cookbook but not edit it.</p>`,
        ),
      );
    return;
  }

  const consent = signConsent(email, {
    redirectUri,
    state: typeof req.query.state === "string" ? req.query.state : "",
    codeChallenge,
  });
  // The approval form hands off to Claude's callback; browsers apply
  // form-action to that redirect, so name the allowed origins.
  res.setHeader(
    "Content-Security-Policy",
    `default-src 'none'; style-src 'unsafe-inline'; form-action ${formActionSources()}; frame-ancestors 'none'`,
  );
  res.type("html").send(consentPage(email, new URL(redirectUri).host, consent));
});

// POST /oauth/mcp/authorize — the editor's decision. The signed consent token
// pins the request and the editor; the SameSite=Lax session cookie keeps a
// cross-site post from carrying the session at all.
router.post("/authorize", (req: Request, res: Response) => {
  const email = editorEmail(req);
  if (!email) {
    res.status(401).json({ error: "Not signed in as an editor." });
    return;
  }
  const params = verifyConsent(String(req.body?.consent ?? ""), email);
  if (!params || !isAllowedRedirect(params.redirectUri)) {
    res.status(400).json({ error: "invalid_request", error_description: "Consent expired; try again" });
    return;
  }
  const url = new URL(params.redirectUri);
  if (params.state) url.searchParams.set("state", params.state);
  if (req.body?.decision !== "allow") {
    url.searchParams.set("error", "access_denied");
  } else {
    url.searchParams.set("code", createAuthCode(email, params.redirectUri, params.codeChallenge));
  }
  res.redirect(303, url.toString());
});

// POST /oauth/mcp/token — authorization_code (+PKCE) or refresh_token grant.
// Claude posts this form-encoded (express.urlencoded in server/index.ts).
router.post("/token", limiter, (req: Request, res: Response) => {
  const grant = req.body?.grant_type;
  if (grant !== "authorization_code" && grant !== "refresh_token") {
    res.status(400).json({ error: "unsupported_grant_type" });
    return;
  }
  const result =
    grant === "refresh_token"
      ? refreshTokens(String(req.body?.refresh_token ?? ""))
      : exchangeCode({
          code: String(req.body?.code ?? ""),
          codeVerifier: String(req.body?.code_verifier ?? ""),
          redirectUri: String(req.body?.redirect_uri ?? ""),
        });
  if (!result) {
    res.status(400).json({ error: "invalid_grant" });
    return;
  }
  res.set("Cache-Control", "no-store").json(result);
});

/** Discovery documents at the site root (and the /api/mcp-suffixed paths some clients probe). */
export function mountMcpDiscovery(app: Express): void {
  const resourceMeta = (req: Request, res: Response) => {
    const base = baseUrl(req);
    res.json({
      resource: `${base}/api/mcp`,
      authorization_servers: [base],
      scopes_supported: ["mcp"],
      resource_name: `${SITE_NAME} MCP`,
    });
  };
  app.get("/.well-known/oauth-protected-resource", resourceMeta);
  app.get("/.well-known/oauth-protected-resource/api/mcp", resourceMeta);

  const authServerMeta = (req: Request, res: Response) => {
    const base = baseUrl(req);
    res.json({
      issuer: base,
      authorization_endpoint: `${base}/oauth/mcp/authorize`,
      token_endpoint: `${base}/oauth/mcp/token`,
      registration_endpoint: `${base}/oauth/mcp/register`,
      scopes_supported: ["mcp"],
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code", "refresh_token"],
      token_endpoint_auth_methods_supported: ["none"],
      code_challenge_methods_supported: ["S256"],
    });
  };
  app.get("/.well-known/oauth-authorization-server", authServerMeta);
  app.get("/.well-known/oauth-authorization-server/api/mcp", authServerMeta);
}

export default router;
