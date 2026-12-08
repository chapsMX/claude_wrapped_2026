/**
 * Google Drive backup of the order PDFs, through Drive's REST API (no SDK). Server only.
 *
 * Two ways to authenticate, the first one configured wins:
 *  1. Service account (GOOGLE_SERVICE_ACCOUNT_JSON). Service accounts have no storage
 *     of their own, so the folder must be in a Shared Drive (Google Workspace).
 *  2. OAuth refresh token of a regular Google account (GOOGLE_OAUTH_CLIENT_ID,
 *     GOOGLE_OAUTH_CLIENT_SECRET, GOOGLE_OAUTH_REFRESH_TOKEN), for a personal Drive.
 * GOOGLE_DRIVE_FOLDER_ID is the destination folder.
 */
import { createSign } from 'node:crypto';

// Full Drive scope: drive.file can't write into a folder the app didn't create. A service account only sees what is shared with it.
const SCOPE = 'https://www.googleapis.com/auth/drive';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

type ServiceAccount = { client_email: string; private_key: string };

function serviceAccount(): ServiceAccount | null {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '';
  if (!raw) return null;
  // Raw JSON or base64 of it (easier to paste into Vercel).
  const json = raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
  const sa = JSON.parse(json) as ServiceAccount;
  return sa.client_email && sa.private_key ? sa : null;
}

const oauth = () => {
  const id = process.env.GOOGLE_OAUTH_CLIENT_ID || '';
  const secret = process.env.GOOGLE_OAUTH_CLIENT_SECRET || '';
  const refresh = process.env.GOOGLE_OAUTH_REFRESH_TOKEN || '';
  return id && secret && refresh ? { id, secret, refresh } : null;
};

export const driveConfigured = () => !!process.env.GOOGLE_DRIVE_FOLDER_ID && (!!process.env.GOOGLE_SERVICE_ACCOUNT_JSON || oauth() !== null);

const b64url = (s: string | Buffer) => Buffer.from(s).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function accessToken(): Promise<string> {
  const sa = serviceAccount();
  let body: URLSearchParams;
  if (sa) {
    const now = Math.floor(Date.now() / 1000);
    const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claims = b64url(JSON.stringify({ iss: sa.client_email, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 }));
    const signature = b64url(createSign('RSA-SHA256').update(`${head}.${claims}`).sign(sa.private_key));
    body = new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claims}.${signature}` });
  } else {
    const o = oauth();
    if (!o) throw new Error('Google Drive no está configurado.');
    body = new URLSearchParams({ grant_type: 'refresh_token', client_id: o.id, client_secret: o.secret, refresh_token: o.refresh });
  }
  const res = await fetch(TOKEN_URL, { method: 'POST', body, cache: 'no-store' });
  const data = (await res.json()) as { access_token?: string; error?: string };
  if (!res.ok || !data.access_token) throw new Error(`Google token: ${data.error || res.status}`);
  return data.access_token;
}

/** Uploads a PDF to the backup folder and returns its Drive link. */
export async function uploadToDrive(fileName: string, pdf: Uint8Array): Promise<string> {
  const folder = process.env.GOOGLE_DRIVE_FOLDER_ID || '';
  const token = await accessToken();
  const boundary = `cw${Date.now().toString(36)}`;
  const meta = JSON.stringify({ name: fileName, parents: [folder], mimeType: 'application/pdf' });
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${boundary}\r\nContent-Type: application/pdf\r\n\r\n`),
    Buffer.from(pdf),
    Buffer.from(`\r\n--${boundary}--`),
  ]);
  const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,webViewLink', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
    cache: 'no-store',
  });
  const data = (await res.json()) as { id?: string; webViewLink?: string; error?: { message: string } };
  if (!res.ok || !data.id) throw new Error(`Drive: ${data.error?.message || res.status}`);
  return data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`;
}
