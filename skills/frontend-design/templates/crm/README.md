# CRM template

A sortable, filterable pipeline table on Limi site data, built from the shadcn components in `src/components/ui`. Edit only `src/config.ts`.

1. `cp -r $SKILL/templates/crm site && cd site`
2. Publish the site once (or pick it with `Limi:list_sites`) for its `siteId`. For team editing, call `Limi:set_site_access` with `access: "members"`, then set `TEAM_EDITS = true`. The team opens the site's link signed in to Limi (members of the workspace), or with its password if one was added; anyone else's changes are refused.
3. `Limi:set_site_collection` with `collection` = `COLLECTION` and every key = `STAGE` plus each `FIELDS` key:
   - `TEAM_EDITS = true` (members only): `publicWrite: true`, `publicRead: true`, `fields` and `showFields` = every key. Put `formUrl` in `FORM_URL` and `turnstileSiteKey` (or `""`) in `TURNSTILE_KEY`.
   - `TEAM_EDITS = false`: `publicRead: true`, `fields` = every key. On a public site leave email, phone and other personal fields out of `FIELDS` and `fields`; records saved in chat can still hold them.
4. In `src/config.ts`: `TITLE`, `STAGES`, `FIELDS`, `CARD_TITLE`, `CARD_SUBTITLE`, `THEME`. Colours beyond `THEME` live in `src/index.css`. Every select field (like Owner) is a filter on its own.
   - `FOLLOW_UP`: a date field key. The table marks today and overdue, and "Follow-ups due" filters to them. `""` turns it off.
   - `VALUE` and `CURRENCY`: a number field key and an ISO currency code. The pipeline row totals each stage. `""` shows counts only.
   - `NOTES`: a long text field key. The sheet shows it as dated notes, newest first, with "Add note". `""` keeps it a plain text box.
5. Fill or change entries in chat with `Limi:save_site_records` (an `id` changes only the fields sent) and `Limi:delete_site_records`. The page reads `_data/<collection>.json` on its own. Import: ask Limi in chat, which saves them with `save_site_records`, 50 at a time. Notes saved in chat use one line each, `YYYY-MM-DD: text`, newest first.
6. Anything you add is built from `src/components/ui`; for another component, `npx shadcn@latest add <name>`. Never raw inputs, selects or buttons. Errors go through `toast.error` from `sonner` (the `<Toaster />` is in `src/main.tsx`), never a line of text in the page. Icons come only from `src/components/icons.tsx` (Hugeicons, the Limi app's set): add one line there for a new one, and point a new component's icon imports at it. Values stay React text; no entries in browser storage.
7. `npm install && npm run build`
8. `npx playwright install chromium && node $SKILL/scripts/check.mjs dist /`: fix until it prints "No problems found.", and look at the screenshots. With `TEAM_EDITS` on, a placeholder `FORM_URL` fails this check on purpose.
9. Publish with SKILL.md's upload steps.
