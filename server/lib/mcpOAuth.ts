import { createHash, randomBytes } from "node:crypto";
import type { Request } from "express";
import jwt from "jsonwebtoken";
import { isEditorEmail } from "./auth";

// OAuth 2.0 (Authorization Code + PKCE) for Claude's MCP connector.
//
// - Authorize needs the site's own Google session for an EDITOR_EMAILS address
//   and an explicit Allow on the consent page.
// - Nothing is stored: consent, code, access and refresh tokens are JWTs signed
//   with JWT_SECRET, each with its own `typ` and the `cookbook-mcp` audience, so
//   none can stand in for another (or for the site's session cookie).
// - Codes need PKCE (S256) and live 5 minutes; PKCE binds a code to the client
//   that started the flow.
// - Every token use re-checks EDITOR_EMAILS, so removing an email cuts off its
//   connector on the next request.

const AUDIENCE = "cookbook-mcp";
const CONSENT_TTL_SEC = 10 * 60;
const CODE_TTL_SEC = 5 * 60;
const TOKEN_TTL_SEC = 30 * 24 * 60 * 60; // 30 days

type TokenType = "consent" | "code" | "access" | "refresh";

function secret(): string {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("JWT_SECRET is not set.");
  return s;
}

function sign(typ: TokenType, claims: Record<string, unknown>, ttlSec: number): string {
  return jwt.sign({ ...claims, typ }, secret(), { audience: AUDIENCE, expiresIn: ttlSec });
}

/** Verify a token of one type; null on any failure (expired, wrong type, tampered). */
function verify<T extends Record<string, unknown>>(token: string, typ: TokenType): (T & { sub: string }) | null {
  if (!token) return null;
  try {
    const claims = jwt.verify(token, secret(), { audience: AUDIENCE }) as T & {
      typ?: string;
      sub?: string;
    };
    if (claims.typ !== typ || typeof claims.sub !== "string") return null;
    return claims as T & { sub: string };
  } catch {
    return null;
  }
}

function b64url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Public origin of this deployment (trust proxy makes req.protocol https on Vercel). */
export function baseUrl(req: Request): string {
  const envUrl = process.env.PUBLIC_BASE_URL;
  if (envUrl) return envUrl.replace(/\/$/, "");
  return `${req.protocol}://${req.get("host")}`;
}

// --- Redirect allowlist --------------------------------------------------

// Claude's hosted connector callbacks, plus loopback for local clients
// (RFC 8252). Extend with MCP_REDIRECT_ORIGINS (comma-separated origins).
const DEFAULT_ORIGINS = ["https://claude.ai", "https://claude.com"];
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function extraOrigins(): string[] {
  return (process.env.MCP_REDIRECT_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function isAllowedRedirect(uri: string): boolean {
  let url: URL;
  try {
    url = new URL(uri);
  } catch {
    return false;
  }
  if (url.protocol === "http:" && LOOPBACK_HOSTS.has(url.hostname)) return true;
  return url.protocol === "https:" && [...DEFAULT_ORIGINS, ...extraOrigins()].includes(url.origin);
}

/** Origins the consent form may hand off to (CSP form-action). */
export function formActionSources(): string {
  return ["'self'", ...DEFAULT_ORIGINS, ...extraOrigins(), "http://localhost:*", "http://127.0.0.1:*"].join(
    " ",
  );
}

// --- Registration --------------------------------------------------------

/** Dynamic Client Registration: public clients, nothing stored. */
export function newClientId(): string {
  return `mcp_${b64url(randomBytes(12))}`;
}

// --- Consent -------------------------------------------------------------

export interface AuthorizeParams {
  redirectUri: string;
  state: string;
  codeChallenge: string;
}

/** Pins the request the editor is approving, so the Allow POST can't be
 *  altered or replayed for someone else. */
export function signConsent(email: string, params: AuthorizeParams): string {
  return sign("consent", { sub: email, ...params }, CONSENT_TTL_SEC);
}

export function verifyConsent(token: string, email: string): AuthorizeParams | null {
  const c = verify<Partial<AuthorizeParams>>(token, "consent");
  if (!c || c.sub !== email || !c.redirectUri || !c.codeChallenge) return null;
  return { redirectUri: c.redirectUri, state: c.state ?? "", codeChallenge: c.codeChallenge };
}

// --- Codes and tokens ----------------------------------------------------

export function createAuthCode(email: string, redirectUri: string, codeChallenge: string): string {
  return sign("code", { sub: email, redirectUri, codeChallenge }, CODE_TTL_SEC);
}

function pkceMatches(verifier: string, challenge: string): boolean {
  if (!verifier || !challenge) return false;
  return b64url(createHash("sha256").update(verifier).digest()) === challenge;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: "Bearer";
  expires_in: number;
  scope: string;
}

function issueTokens(email: string): TokenResponse {
  return {
    access_token: sign("access", { sub: email, scope: "mcp" }, TOKEN_TTL_SEC),
    refresh_token: sign("refresh", { sub: email, scope: "mcp" }, TOKEN_TTL_SEC),
    token_type: "Bearer",
    expires_in: TOKEN_TTL_SEC,
    scope: "mcp",
  };
}

/** authorization_code grant: the code, its redirect URI and the PKCE verifier must all match. */
export function exchangeCode(params: {
  code: string;
  codeVerifier: string;
  redirectUri: string;
}): TokenResponse | null {
  const c = verify<{ redirectUri?: string; codeChallenge?: string }>(params.code, "code");
  if (!c || !isEditorEmail(c.sub)) return null;
  if (params.redirectUri !== c.redirectUri) return null;
  if (!pkceMatches(params.codeVerifier, c.codeChallenge ?? "")) return null;
  return issueTokens(c.sub);
}

/** refresh_token grant: refresh tokens only, and the email must still be an editor. */
export function refreshTokens(refreshToken: string): TokenResponse | null {
  const c = verify(refreshToken, "refresh");
  return c && isEditorEmail(c.sub) ? issueTokens(c.sub) : null;
}

/** The editor email an access token speaks for, or null. Never accepts refresh tokens. */
export function bearerEditor(token: string): string | null {
  const c = verify(token, "access");
  return c && isEditorEmail(c.sub) ? c.sub : null;
}
