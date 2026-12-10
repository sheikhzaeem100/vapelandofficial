import type { Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import type { DB } from './db';
import type { AdminUser, Role } from '../shared/types';

const encoder = new TextEncoder();
const SESSION_COOKIE = 'vl_session';
const PBKDF2_ITERATIONS = 150_000;
const TOKEN_TTL_SECONDS = 60 * 60 * 12;

/* ------------------------------------------------------------------ base64 */

function b64url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlToBytes(value: string): Uint8Array {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/* -------------------------------------------------------------- passwords */

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations, hash: 'SHA-256' },
    key,
    256,
  );
  return new Uint8Array(bits);
}

/** Stored format: pbkdf2$<iterations>$<saltHex>$<hashHex> */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 10_000) return false;
  const salt = fromHex(parts[2]);
  const expected = parts[3];
  const actual = toHex(await pbkdf2(password, salt, iterations));
  return constantTimeEqual(actual, expected);
}

/* ----------------------------------------------------------------- tokens */

export interface SessionClaims {
  sub: number;
  email: string;
  role: Role;
  name: string;
  exp: number;
  iat: number;
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export async function signToken(
  claims: Omit<SessionClaims, 'exp' | 'iat'>,
  secret: string,
): Promise<string> {
  const issued = Math.floor(Date.now() / 1000);
  const payload: SessionClaims = { ...claims, iat: issued, exp: issued + TOKEN_TTL_SECONDS };
  const header = b64url(encoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const body = b64url(encoder.encode(JSON.stringify(payload)));
  const signature = await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(`${header}.${body}`));
  return `${header}.${body}.${b64url(new Uint8Array(signature))}`;
}

export async function verifyToken(token: string, secret: string): Promise<SessionClaims | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;
  const valid = await crypto.subtle.verify(
    'HMAC',
    await hmacKey(secret),
    b64urlToBytes(signature) as unknown as BufferSource,
    encoder.encode(`${header}.${body}`),
  );
  if (!valid) return null;
  try {
    const claims = JSON.parse(new TextDecoder().decode(b64urlToBytes(body))) as SessionClaims;
    if (!claims?.exp || claims.exp * 1000 < Date.now()) return null;
    if (claims.role !== 'admin' && claims.role !== 'editor') return null;
    return claims;
  } catch {
    return null;
  }
}

/* ---------------------------------------------------------------- cookies */

function isSecureRequest(c: Context): boolean {
  const proto = c.req.header('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';
  const host = c.req.header('host') ?? '';
  return !(host.startsWith('localhost') || host.startsWith('127.0.0.1'));
}

export async function establishSession(c: Context, user: AdminUser, secret: string): Promise<void> {
  const token = await signToken(
    { sub: user.id, email: user.email, role: user.role, name: user.name },
    secret,
  );
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isSecureRequest(c),
    path: '/',
    maxAge: TOKEN_TTL_SECONDS,
  });
}

export function clearSession(c: Context): void {
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
}

export async function readSession(c: Context, secret: string): Promise<SessionClaims | null> {
  const header = c.req.header('authorization');
  const bearer = header?.toLowerCase().startsWith('bearer ') ? header.slice(7).trim() : null;
  const token = getCookie(c, SESSION_COOKIE) ?? bearer;
  if (!token) return null;
  return verifyToken(token, secret);
}

export interface AuthContext {
  db: DB;
  secret: string;
}

/** Loads the session user from the database so revoked/disabled accounts lose access immediately. */
export async function currentUser(c: Context, auth: AuthContext): Promise<AdminUser | null> {
  const claims = await readSession(c, auth.secret);
  if (!claims) return null;
  const user = await auth.db.first<AdminUser & { password_hash: string }>(
    'SELECT id, email, name, role, active, created_at, last_login_at FROM users WHERE id = ? AND active = 1',
    [claims.sub],
  );
  if (!user) return null;
  return user;
}

export function requireRole(role: Role) {
  const rank: Record<Role, number> = { editor: 1, admin: 2 };
  return (userRole: Role) => rank[userRole] >= rank[role];
}

/* ------------------------------------------------------------ rate limits */

interface Bucket {
  count: number;
  resetAt: number;
}

const loginAttempts = new Map<string, Bucket>();

export function checkLoginRate(ip: string): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  const bucket = loginAttempts.get(ip);
  if (!bucket || bucket.resetAt < now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return { allowed: true, retryAfter: 0 };
  }
  bucket.count += 1;
  if (bucket.count > 12) {
    return { allowed: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfter: 0 };
}

export function clearLoginRate(ip: string): void {
  loginAttempts.delete(ip);
}

export { SESSION_COOKIE };
