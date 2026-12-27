# Forms and lists

A site can take form answers (a signup, a contact form, a waitlist) and show lists you keep for it (products, testimonials, team members). Both live in a site's **collections**. Set one up before you build the part of the page that uses it.

1. **`Limi:set_site_collection`** with the site's `siteId` (publish the site once first if it is new), a `collection` name (`signups`, `products`), and:
   - a form (a signup, a waitlist, a contact form): `publicWrite: true` and `fields` naming what the form sends (`["name", "email"]`). Leave `publicRead` off: answers with emails or phone numbers must never be public.
   - a list the site shows: `publicRead: true` and `fields` naming what visitors may see (`["name", "price", "image"]`). Any other field you save stays private.
   - a form whose answers the site shows (reviews, a guestbook): `publicWrite: true`, `publicRead: true`, `fields` for what visitors send, and `showFields` for what everyone sees (`["name", "review"]`). Never put an email or a phone number in `showFields`. A visitor's answer stays hidden until the person picks it, so a stranger can't post to the page: tell them, and when they say which, call `Limi:show_site_records` with those ids (`Limi:list_site_records` with `pending: true` lists the hidden ones).
   - a private list (a team's deals): neither; only you see it, in chat.

   It returns `formUrl` and `dataUrl`, and `turnstileSiteKey` when the bot check is on. Fill a list with `Limi:save_site_records` (50 at a time; add a `position` field if the order matters); what you save shows at once, no approving needed.
2. **In the build**, one helper, `src/lib/site-data.ts`. The form posts as `text/plain` so the browser sends one request, not two; the list file sits in the site's own folder, so its path is relative. No key or secret goes in the build; none is needed.
   ```ts
   // Each form's formUrl, exactly as set_site_collection returned it.
   export const SIGNUP_FORM = "<formUrl>";

   export async function sendForm(formUrl: string, answers: Record<string, string>): Promise<boolean> {
     const res = await fetch(formUrl, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(answers) }).catch(() => null);
     return res?.status === 201;
   }

   export type SiteRecord<T> = { id: string; createdAt: string; data: T };
   export async function readList<T>(collection: string): Promise<SiteRecord<T>[]> {
     const res = await fetch(`_data/${collection}.json`, { cache: "no-cache" }).catch(() => null);
     if (!res?.ok) return [];
     const body = (await res.json().catch(() => null)) as { records?: SiteRecord<T>[] } | null;
     return body?.records ?? [];
   }
   ```
3. **A form** has a hidden honeypot input, `<input name="_gotcha" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />`, sent with the answers: people leave it empty, bots fill it, and their post is dropped. While sending, disable the button. On `true`, show a thank-you line in place of the form; on `false`, keep what they typed and call `toast.error("That didn't send. Try again in a moment.")`. A person sends 5 answers a minute at most.

   **When `turnstileSiteKey` came back**, every post must carry Cloudflare's invisible bot check, or it is refused. Load its script once in `index.html`'s `<head>`, `<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" defer></script>`, and render the widget from code (Cloudflare's way for single-page apps: a form on a later page would be missed by the automatic scan). Put `<div ref={check.box} />` inside the form, send `{ ...answers, _turnstile: check.token() }`, and call `check.reset()` after every send, sent or not: a token works once and lasts 5 minutes.
   ```ts
   // src/lib/turnstile.ts. TURNSTILE_KEY is turnstileSiteKey, exactly as returned; it is public, unlike a secret.
   import { useEffect, useRef } from "react";
   type Turnstile = { render(el: HTMLElement, o: { sitekey: string }): string; getResponse(id: string): string | undefined; reset(id: string): void; remove(id: string): void };
   const ts = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

   export function useTurnstile(siteKey: string) {
     const box = useRef<HTMLDivElement>(null);
     const id = useRef<string | null>(null);
     useEffect(() => {
       const start = () => { if (!id.current && box.current && ts()) id.current = ts()!.render(box.current, { sitekey: siteKey }); return !!id.current; };
       const wait = start() ? undefined : setInterval(() => start() && clearInterval(wait), 200);
       return () => { clearInterval(wait); if (id.current) ts()?.remove(id.current); id.current = null; };
     }, [siteKey]);
     return { box, token: () => (id.current && ts()?.getResponse(id.current)) || "", reset: () => { if (id.current) ts()?.reset(id.current); } };
   }
   ```
4. **A list** reads `readList` once on load and shows a quiet empty state while it is empty or loading. Records are newest first, the newest 500. The file updates a few seconds after each change.
5. **Show what visitors sent as text, always.** Every site shares one address, so one unsafe page would let a stranger's code run beside every other site:
   - Put values in as React text (`{record.data.name}`) or `textContent`, never `dangerouslySetInnerHTML`, `innerHTML` or `document.write`.
   - A value used as a link is checked first: `new URL(value)` inside `try`, and used only when its `protocol` is `http:` or `https:`. A `javascript:` link runs code when clicked.
   - Never put a visitor's text in a `style`, a `<script>`, or an `onclick`-style attribute.
   - Lists everyone sees never show emails or phone numbers.
6. **In chat later:** "who signed up today?" is `Limi:list_site_records` with the collection and `since` set to the day's start. "Add a testimonial", "mark Acme won", "remove the red bag": `save_site_records` (an `id` changes that record, only the fields sent) or `delete_site_records`. "Show the new reviews": `list_site_records` with `pending: true`, then `show_site_records` with the ids they pick. No rebuild needed: the site reads the new list on its own. `list_sites` names each site's collections.

The local check (`scripts/check.mjs`) has no form address to post to, no `_data/` file and no bot check (it runs only on the live address): check that a failed send shows its toast and the list shows its empty state there, then check the live link once after publishing.

