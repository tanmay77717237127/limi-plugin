// The one file to edit per brand. Everything on the page is built from these settings.

// Shown in the header and the browser tab.
export const TITLE = "Acme Pipeline";

// The collection name given to Limi:set_site_collection.
export const COLLECTION = "deals";

// The formUrl set_site_collection returned, exactly. REPLACE THIS placeholder before building.
export const FORM_URL = "REPLACE_WITH_FORM_URL";

// The turnstileSiteKey set_site_collection returned, or "" when it returned none.
export const TURNSTILE_KEY = "";

// true only for a members-only site (Limi:set_site_access): the team adds, edits and deletes here.
// false: the page only shows the list; entries are added and changed in Limi chat.
export const TEAM_EDITS = false;

export type FieldType = "text" | "email" | "tel" | "url" | "number" | "date" | "textarea" | "select";
export type Field = { key: string; label: string; type: FieldType; options?: string[]; required?: boolean };

// The stage field's key, and the stages in order (filters and sorting follow it). key is what is saved; label is what people see.
export const STAGE = "stage";
export const STAGES = [
  { key: "lead", label: "Lead" },
  { key: "contacted", label: "Contacted" },
  { key: "proposal", label: "Proposal" },
  { key: "won", label: "Won" },
  { key: "lost", label: "Lost" },
];

// Every other field, in form order. Keys use letters, digits and _ (start with a letter).
// set_site_collection's fields (and showFields) must list all of these keys plus STAGE.
export const FIELDS: Field[] = [
  { key: "name", label: "Name", type: "text", required: true },
  { key: "company", label: "Company", type: "text" },
  { key: "email", label: "Email", type: "email" },
  { key: "phone", label: "Phone", type: "tel" },
  { key: "website", label: "Website", type: "url" },
  { key: "value", label: "Deal value", type: "number" },
  { key: "source", label: "Source", type: "select", options: ["Website", "Referral", "Instagram", "Event", "Other"] },
  { key: "owner", label: "Owner", type: "select", options: ["Unassigned", "Sam", "Alex"] },
  { key: "follow_up", label: "Follow up on", type: "date" },
  { key: "notes", label: "Notes", type: "textarea" },
];

// Optional helpers; "" turns one off.
// A date field: the table flags today's and overdue follow-ups, and "Follow-ups due" filters to them.
export const FOLLOW_UP: string = "follow_up";
// A number field: the pipeline row totals it per stage, in CURRENCY (an ISO code like "USD", "EUR", "INR").
export const VALUE: string = "value";
export const CURRENCY: string = "USD";
// A long text field: the sheet keeps it as dated notes, newest first, and adds one with "Add note".
export const NOTES: string = "notes";

// The table's first column: CARD_TITLE on top, CARD_SUBTITLE as a muted line under it.
export const CARD_TITLE = "name";
export const CARD_SUBTITLE = "company";

// Brand look. font: a Google Fonts family with weights 400, 500 and 600. "" keeps the colour in src/index.css.
export const THEME = {
  font: "Instrument Sans",
  primary: "",
  primaryForeground: "",
  radius: "0.625rem",
};
