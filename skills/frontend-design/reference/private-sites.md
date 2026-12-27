# Private sites

## Members only

When only the person's own team should open a site (a CRM, a dashboard, a tracker), call `Limi:set_site_access` with the `siteId` and `access: "members"` after the first publish. People in their Limi workspace open its link signed in to Limi and can change and delete entries; everyone else is asked to sign in. Tell the person: share the link with their team, who need to be in their workspace (Settings → Members). `access: "public"` opens it to everyone again.

## Password, for people outside the workspace

Only when the person asks to let someone outside their workspace in (a client): `Limi:set_site_access` with `access: "members"` and a `password`. Those people enter it on the site's page; the site then opens for 7 days on that device. `password: null` removes it; a new password signs everyone out.

- Use the password the person gives, or pick one of 15 characters or more made of a few words (`blue-river-summer`).
- Never put the password in the build, a page or a list: everything in the build is sent to every visitor.
- Tell the person the link (`url`) and the password once, in that reply.
- Publishing a new version keeps the site private.

## The team edits a private CRM

Only for a members-only site. Everyone who opened it signed in as a member, or with its password, is the team. The signed link they landed on is their proof: the page sends its own `location.pathname` as `_unlock`, and our server checks it. No login, no key in the build.

- Set the collection up as a form and a list: `publicWrite: true`, `publicRead: true`, `fields` for everything the team types (`["name", "company", "stage", "notes"]`) and `showFields` for what the team sees. The list file is served only behind the password, so here it may show the team's own fields; a public site's lists still never show emails or phone numbers.
- A post that carries `_unlock` shows at once; one without it waits for approval like a stranger's.
- Change or delete an entry with `PATCH` or `DELETE` on `formUrl` plus `/` and the record's `id` (from `readList`). A change sends only the fields that changed; the others stay. Only the private host may send these, and a public site refuses them.
  ```ts
  // In src/lib/site-data.ts, beside sendForm. Every call carries the signed link the page was opened with.
  const proof = () => ({ _unlock: location.pathname });
  export const sendTeamForm = (formUrl: string, answers: Record<string, string>) => sendForm(formUrl, { ...answers, ...proof() });
  async function teamCall(method: "PATCH" | "DELETE", url: string, body: object): Promise<boolean> {
    const res = await fetch(url, { method, headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) }).catch(() => null);
    return res?.ok === true;
  }
  export const changeEntry = (formUrl: string, id: string, fields: Record<string, string>) => teamCall("PATCH", `${formUrl}/${encodeURIComponent(id)}`, { ...fields, ...proof() });
  export const deleteEntry = (formUrl: string, id: string) => teamCall("DELETE", `${formUrl}/${encodeURIComponent(id)}`, proof());
  ```
- On `true`, change or remove the row on screen right away; the list file catches up within seconds. On `false`, put the row back and call `toast.error("That didn't save. Try again in a moment.")`. A `403` means their access ran out or changed: `toast.error` asking them to open the site again from its link. One address sends 5 posts and changes a minute at most, so a delete-many button deletes one at a time with a short pause.
- Ask before a delete, in the page's own design (never `window.confirm`): a deleted entry is gone for good.

