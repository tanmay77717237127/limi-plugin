// Limi site data (SKILL.md "Forms and lists" and "The team edits a private CRM"). No key or secret: none is needed.
// Posts go as text/plain so the browser sends one request, not two.

type Answers = Record<string, string | number>;

// 201 = saved. The server answers { ok: true } with no record id; the list file shows the entry seconds later.
export async function sendForm(formUrl: string, answers: Answers): Promise<boolean> {
  const res = await fetch(formUrl, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(answers) }).catch(() => null);
  return res?.status === 201;
}

export type Value = string | number | boolean | null | string[];
export type SiteRecord = { id: string; createdAt: string; data: Record<string, Value | undefined> };

// Newest first, the newest 500. null means it couldn't be read (shown with a retry); no file yet is an empty list.
export async function readList(collection: string): Promise<SiteRecord[] | null> {
  const res = await fetch(`_data/${collection}.json`, { cache: "no-cache" }).catch(() => null);
  if (res?.status === 404) return [];
  if (!res?.ok) return null;
  const body = (await res.json().catch(() => null)) as { records?: SiteRecord[] } | null;
  return body?.records ?? null;
}

// The signed link the site was opened with (a member signed in, or its password), sent back as proof.
const proof = () => ({ _unlock: location.pathname });

// The signed link carries its own expiry; past it the server refuses edits and holds new entries back.
export function linkExpired(): boolean {
  const signed = location.pathname.split("/").find((part) => part.startsWith("bcdn_token="));
  const expires = Number(new URLSearchParams(signed ?? "").get("expires"));
  return expires > 0 && expires * 1000 <= Date.now();
}

export const sendTeamForm = (formUrl: string, answers: Answers) => sendForm(formUrl, { ...answers, ...proof() });

// The HTTP status, 0 when offline. 200 = done; 403 = the link expired or the password changed; 429 = over 5 a minute.
async function teamCall(method: "PATCH" | "DELETE", url: string, body: object): Promise<number> {
  const res = await fetch(url, { method, headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) }).catch(() => null);
  return res?.status ?? 0;
}

// Sends only the fields that changed; the others stay as they are.
export const changeEntry = (formUrl: string, id: string, fields: Answers) =>
  teamCall("PATCH", `${formUrl}/${encodeURIComponent(id)}`, { ...fields, ...proof() });

// 404 means it is already gone.
export const deleteEntry = (formUrl: string, id: string) => teamCall("DELETE", `${formUrl}/${encodeURIComponent(id)}`, proof());
