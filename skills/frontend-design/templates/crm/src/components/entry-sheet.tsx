import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AlertIcon, ExternalLinkIcon, MailIcon, PhoneIcon } from "@/components/icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { CARD_SUBTITLE, CARD_TITLE, FIELDS, NOTES, STAGE, STAGES, TEAM_EDITS, TURNSTILE_KEY, type Field } from "@/config";
import { isoDay, noteLines, safeHref, show, stageOf, STAGE_FIELD, type Entry } from "@/lib/fields";
import { useTurnstile } from "@/lib/turnstile";

export type Outcome = "ok" | "failed" | "expired";
type Values = Record<string, string>;

const FORM_FIELDS = [STAGE_FIELD, ...FIELDS];
const EMAIL = FIELDS.find((f) => f.type === "email")?.key;
const NOT_SAVED = "That didn't save. Try again in a moment.";
export const EXPIRED = "Your access has run out. Open the site again from its link, then try once more.";
const LINKS = {
  email: { Icon: MailIcon, verb: "Email" },
  tel: { Icon: PhoneIcon, verb: "Call" },
  url: { Icon: ExternalLinkIcon, verb: "Open the website of" },
} as const;

const valuesOf = (entry: Entry | null): Values =>
  Object.fromEntries(FORM_FIELDS.map((f) => [f.key, entry ? (f.key === STAGE ? stageOf(entry) : show(entry.data[f.key])) : f.key === STAGE ? STAGES[0].key : ""]));

export function optionsOf(field: Field, current: string) {
  const options = field.key === STAGE ? STAGES.map((s) => ({ value: s.key, label: s.label })) : (field.options ?? []).map((o) => ({ value: o, label: o }));
  // A value saved in chat that isn't an option still shows, under its own name.
  return current && !options.some((o) => o.value === current) ? [...options, { value: current, label: current }] : options;
}

// An email, phone or website value as a link, only when safeHref passes it; anything else stays plain text.
export function FieldLink({ field, value, name, icon = false }: { field: Field; value: string; name: string; icon?: boolean }) {
  const link = field.type in LINKS ? LINKS[field.type as keyof typeof LINKS] : null;
  const href = link && safeHref(field.type, value);
  if (!link || !href) return icon ? null : <>{value}</>;
  const props = { href, "aria-label": `${link.verb} ${name || "this entry"}`, ...(field.type === "url" && { target: "_blank", rel: "noopener noreferrer" }) };
  if (!icon) {
    return (
      <a {...props} className="break-all underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground max-md:inline-flex max-md:min-h-11 max-md:items-center">
        {value}
      </a>
    );
  }
  return (
    <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground" asChild>
      <a {...props} title={props["aria-label"]}>
        <link.Icon />
      </a>
    </Button>
  );
}

function FieldInput({ field, value, name, onChange }: { field: Field; value: string; name: string; onChange: (v: string) => void }) {
  const id = `field-${field.key}`;
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>
        {field.label}
        {field.required && <span className="text-muted-foreground">(required)</span>}
      </Label>
      {field.type === "textarea" ? (
        <Textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} rows={4} />
      ) : field.type === "select" ? (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger id={id} className="w-full">
            <SelectValue placeholder="Choose one" />
          </SelectTrigger>
          <SelectContent>
            {optionsOf(field, value).map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <div className="flex gap-2">
          <Input id={id} type={field.type} value={value} onChange={(e) => onChange(e.target.value)} inputMode={field.type === "number" ? "decimal" : undefined} />
          <FieldLink field={field} value={value} name={name} icon />
        </div>
      )}
    </div>
  );
}

const same = (a: Entry["data"][string], b: string) => show(a).trim().toLowerCase() === b.trim().toLowerCase();

// Same email (any case), or same name and company: likely someone already in the list.
function duplicateOf(values: Values, existing: Entry[]) {
  const email = EMAIL ? (values[EMAIL] ?? "") : "";
  const name = values[CARD_TITLE] ?? "";
  return existing.find(
    (e) => (email.trim() && EMAIL && same(e.data[EMAIL], email)) || (name.trim() && same(e.data[CARD_TITLE], name) && same(e.data[CARD_SUBTITLE], values[CARD_SUBTITLE] ?? "")),
  );
}

function NoteList({ notes }: { notes: string }) {
  const lines = noteLines(notes);
  if (lines.length === 0) return <p className="text-sm text-muted-foreground">No notes yet.</p>;
  return (
    <ol className="grid gap-3">
      {lines.map((line, i) => (
        <li key={i} className="grid gap-0.5 border-l-2 pl-3">
          {line.date && <span className="text-xs text-muted-foreground tabular-nums">{line.date}</span>}
          <span className="text-sm break-words whitespace-pre-wrap">{line.text}</span>
        </li>
      ))}
    </ol>
  );
}

type Props = {
  open: boolean;
  entry: Entry | null;
  existing: Entry[];
  onOpenEntry: (entry: Entry) => void;
  onOpenChange: (open: boolean) => void;
  onAdd: (answers: Values) => Promise<Outcome>;
  onSave: (entry: Entry, changed: Values) => Promise<Outcome>;
  onDelete: (entry: Entry) => Promise<Outcome>;
};

// App gives each opening a new key, so the form starts fresh from the entry it opened on.
export function EntrySheet({ open, entry, existing, onOpenEntry, onOpenChange, onAdd, onSave, onDelete }: Props) {
  const [values, setValues] = useState<Values>(() => valuesOf(entry));
  // Fields saved while the sheet stays open (a note), so they don't count as unsaved changes.
  const [saved, setSaved] = useState<Values>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [duplicate, setDuplicate] = useState<Entry | null>(null);
  const honeypot = useRef<HTMLInputElement>(null);
  const check = useTurnstile(entry ? "" : TURNSTILE_KEY);

  const adding = entry === null;
  const editable = TEAM_EDITS && !entry?.pending;
  const original = { ...valuesOf(entry), ...saved };
  const changed = Object.fromEntries(Object.entries(values).filter(([k, v]) => v !== original[k]));
  const title = adding ? "New entry" : show(entry.data[CARD_TITLE]) || "Untitled";

  async function run(action: () => Promise<Outcome>, failed: string) {
    setBusy(true);
    const outcome = await action();
    setBusy(false);
    if (outcome === "ok") onOpenChange(false);
    else toast.error(outcome === "expired" ? EXPIRED : failed);
  }

  function send() {
    setDuplicate(null);
    const answers = Object.fromEntries(Object.entries(values).filter(([, v]) => v.trim()));
    if (NOTES && answers[NOTES]) answers[NOTES] = `${isoDay()}: ${answers[NOTES].trim().replace(/\s+/g, " ")}`;
    const extra: Values = { _gotcha: honeypot.current?.value ?? "", ...(TURNSTILE_KEY ? { _turnstile: check.token() } : {}) };
    return run(async () => {
      const outcome = await onAdd({ ...answers, ...extra });
      check.reset();
      return outcome;
    }, "That didn't send. Try again in a moment.");
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const missing = FORM_FIELDS.find((f) => f.required && !values[f.key]?.trim());
    if (missing) return void toast.error(`Fill in ${missing.label}.`);
    if (!adding) return run(() => onSave(entry, changed), NOT_SAVED);
    const found = duplicateOf(values, existing);
    if (found) return setDuplicate(found);
    send();
  }

  // Prepends one dated line and sends only the notes field; the sheet stays open.
  async function addNote() {
    const text = note.trim().replace(/\s+/g, " ");
    if (!text || !entry) return;
    const next = [`${isoDay()}: ${text}`, values[NOTES]].filter(Boolean).join("\n");
    setBusy(true);
    const outcome = await onSave({ ...entry, data: { ...entry.data, [NOTES]: original[NOTES] } }, { [NOTES]: next });
    setBusy(false);
    if (outcome !== "ok") return void toast.error(outcome === "expired" ? EXPIRED : NOT_SAVED);
    setSaved((s) => ({ ...s, [NOTES]: next }));
    setValues((v) => ({ ...v, [NOTES]: next }));
    setNote("");
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="gap-0 outline-none sm:max-w-md"
        // Focus the panel itself, not the first field: no focus ring on open, and Tab still moves into the form.
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          (e.currentTarget as HTMLElement).focus();
        }}
      >
        <SheetHeader className="border-b pr-14">
          <SheetTitle className="text-lg break-words">{title}</SheetTitle>
          <SheetDescription>
            {adding ? "Add someone to the pipeline." : entry.pending ? "Just added. You can edit it in a few seconds." : `Added ${new Date(entry.createdAt).toLocaleDateString()}`}
          </SheetDescription>
        </SheetHeader>

        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-5 overflow-y-auto p-4">
            {editable || adding ? (
              FORM_FIELDS.map((f) =>
                f.key === NOTES && !adding ? (
                  <div key={f.key} className="grid gap-3">
                    <Label htmlFor="add-note">{f.label}</Label>
                    <NoteList notes={values[f.key] ?? ""} />
                    <Textarea id="add-note" placeholder="Add a note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
                    <Button type="button" variant="outline" className="justify-self-start" disabled={busy || !note.trim()} onClick={addNote}>
                      Add note
                    </Button>
                  </div>
                ) : (
                  <FieldInput key={f.key} field={f} value={values[f.key] ?? ""} name={values[CARD_TITLE] ?? ""} onChange={(v) => setValues((s) => ({ ...s, [f.key]: v }))} />
                ),
              )
            ) : (
              <dl className="grid gap-4">
                {FORM_FIELDS.filter((f) => values[f.key] && f.key !== CARD_TITLE).map((f) => (
                  <div key={f.key} className="grid gap-1">
                    <dt className="text-xs font-medium text-muted-foreground">{f.label}</dt>
                    <dd className="text-sm break-words whitespace-pre-wrap">
                      {f.key === STAGE ? (
                        optionsOf(f, values[f.key]).find((o) => o.value === values[f.key])?.label
                      ) : f.key === NOTES ? (
                        <NoteList notes={values[f.key]} />
                      ) : (
                        <FieldLink field={f} value={values[f.key]} name={title} />
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {adding && <input ref={honeypot} name="_gotcha" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />}
            {adding && TURNSTILE_KEY && <div ref={check.box} />}
          </div>

          {(editable || adding) && (
            <SheetFooter className="border-t">
              {duplicate && (
                <div role="alert" className="grid gap-3 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm">
                  <p className="flex items-start gap-2">
                    <AlertIcon className="mt-0.5 size-4 shrink-0 text-warning" />
                    Looks like {show(duplicate.data[CARD_TITLE]) || "this entry"} is already here.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => onOpenEntry(duplicate)}>
                      Open it
                    </Button>
                    <Button type="button" variant="ghost" size="sm" onClick={send}>
                      Add anyway
                    </Button>
                  </div>
                </div>
              )}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                {!adding && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button type="button" variant="destructive" disabled={busy}>
                        Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete {title}?</AlertDialogTitle>
                        <AlertDialogDescription>This entry is gone for good once deleted.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep it</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={() => run(() => onDelete(entry), "That didn't delete. Try again in a moment.")}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
                <Button type="submit" disabled={busy || (!adding && Object.keys(changed).length === 0)} className="sm:ml-auto">
                  {busy ? (adding ? "Sending…" : "Saving…") : adding ? "Add entry" : "Save changes"}
                </Button>
              </div>
            </SheetFooter>
          )}
        </form>
      </SheetContent>
    </Sheet>
  );
}
