import { useCallback, useEffect, useMemo, useReducer, useState } from "react";
import { toast } from "sonner";
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, ClockIcon, ColumnsIcon, DownloadIcon, FilterIcon, PlusIcon, SearchIcon, XIcon } from "@/components/icons";
import { EntrySheet, EXPIRED, FieldLink, optionsOf, type Outcome } from "@/components/entry-sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CARD_SUBTITLE, CARD_TITLE, COLLECTION, FIELDS, FOLLOW_UP, FORM_URL, STAGE, STAGES, TEAM_EDITS, TITLE, VALUE } from "@/config";
import { amountOf, daysUntil, downloadCsv, fieldByKey, isoDay, matches, money, show, stagesIn, stageOf, STAGE_FIELD, toAnswer, toCsv, type Entry } from "@/lib/fields";
import { changeEntry, deleteEntry, linkExpired, readList, sendTeamForm, type SiteRecord } from "@/lib/site-data";

// The list file catches up a few seconds after a change; until then the page shows its own changes on top of it.
const RELOAD_MS = 5000;
const KEEP_LOCAL_MS = 60_000;
// The server takes 5 changes a minute from one address: a bulk run waits and retries the one it was refused.
const PER_MINUTE = 5;
const RETRY_MS = 15_000;
const RETRIES = 8;

const ADDED = "createdAt";
const COLUMNS_KEY = `crm-columns:${TITLE}:${COLLECTION}`;
// The first column shows CARD_TITLE and CARD_SUBTITLE; every other field but long text gets its own column.
const FIELD_COLUMNS = FIELDS.filter((f) => f.type !== "textarea" && f.key !== CARD_TITLE && f.key !== CARD_SUBTITLE);
const COLUMNS = [
  { key: CARD_TITLE, label: fieldByKey(CARD_TITLE)?.label ?? CARD_TITLE },
  { key: STAGE, label: STAGE_FIELD.label },
  ...FIELD_COLUMNS.map((f) => ({ key: f.key, label: f.label })),
  { key: ADDED, label: "Added" },
];
// Stage and every select field can be filtered on; the options come from the config and the data.
const FILTER_FIELDS = [STAGE_FIELD, ...FIELDS.filter((f) => f.type === "select")];
const FAILED = "That didn't save. Try again in a moment.";

type Local = { data: Entry["data"]; at: number };
type State = {
  status: "loading" | "ready" | "error";
  server: SiteRecord[];
  added: (Local & { id: string })[];
  patches: Record<string, Local>;
  deleted: string[];
};
type Action =
  | { type: "loading" }
  | { type: "loaded"; records: SiteRecord[] | null }
  | { type: "add"; id: string; data: Entry["data"] }
  | { type: "patch"; id: string; data: Entry["data"] }
  | { type: "delete" | "undelete"; id: string };

const sameAs = (sent: Entry["data"], record: SiteRecord) => Object.entries(sent).every(([k, v]) => show(record.data[k]) === show(v));

function reducer(state: State, action: Action): State {
  const now = Date.now();
  switch (action.type) {
    case "loading":
      return { ...state, status: "loading" };
    case "loaded": {
      // A failed re-read keeps what is on screen; only the first read shows the error.
      if (!action.records) return state.status === "ready" ? state : { ...state, status: "error" };
      const records = action.records;
      return {
        ...state,
        status: "ready",
        server: records,
        added: state.added.filter((a) => !records.some((r) => sameAs(a.data, r))),
        patches: Object.fromEntries(Object.entries(state.patches).filter(([, p]) => now - p.at < KEEP_LOCAL_MS)),
      };
    }
    case "add":
      return { ...state, added: [{ id: action.id, data: action.data, at: now }, ...state.added] };
    case "patch":
      return { ...state, patches: { ...state.patches, [action.id]: { data: { ...state.patches[action.id]?.data, ...action.data }, at: now } } };
    case "delete":
      return { ...state, deleted: [...state.deleted, action.id] };
    case "undelete":
      return { ...state, deleted: state.deleted.filter((id) => id !== action.id) };
  }
}

function entriesOf(state: State): Entry[] {
  const fromServer = state.server
    .filter((r) => !state.deleted.includes(r.id))
    .map((r) => (state.patches[r.id] ? { ...r, data: { ...r.data, ...state.patches[r.id].data } } : r));
  const added = state.added.map((a) => ({ id: a.id, createdAt: new Date(a.at).toISOString(), data: a.data, pending: true }));
  return [...added, ...fromServer];
}

type Sort = { key: string; dir: "asc" | "desc" };
const valueOf = (entry: Entry, key: string) => (key === STAGE ? stageOf(entry) : show(entry.data[key]));

// Numbers by value, stages in their order, dates as ISO text; empty values always last.
function sortValue(entry: Entry, key: string): string | number {
  if (key === ADDED) return entry.createdAt;
  if (key === STAGE) {
    const i = STAGES.findIndex((s) => s.key === stageOf(entry));
    return i === -1 ? STAGES.length : i;
  }
  const text = show(entry.data[key]);
  return fieldByKey(key)?.type === "number" && text !== "" && Number.isFinite(Number(text)) ? Number(text) : text.toLowerCase();
}

function sortEntries(entries: Entry[], { key, dir }: Sort): Entry[] {
  const sign = dir === "asc" ? 1 : -1;
  return [...entries].sort((a, b) => {
    const x = sortValue(a, key);
    const y = sortValue(b, key);
    if (x === "" || y === "") return x === y ? 0 : x === "" ? 1 : -1;
    return sign * (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true }));
  });
}

// A select field's options from the config, plus any other value already saved (from chat), so none is hidden.
function optionsIn(key: string, options: string[], entries: Entry[]) {
  const extra = [...new Set(entries.map((e) => show(e.data[key])))].filter((v) => v && !options.includes(v));
  return [...options, ...extra].map((v) => ({ value: v, label: v }));
}

const DATE_STYLE = { day: "numeric", month: "short", year: "numeric" } as const;
const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, DATE_STYLE);
// Due today or overdue; nothing is due when FOLLOW_UP is "".
const isDue = (entry: Entry) => FOLLOW_UP !== "" && (daysUntil(show(entry.data[FOLLOW_UP])) ?? 1) <= 0;

function FollowUp({ value }: { value: string }) {
  const days = daysUntil(value);
  if (days === null) return <>{value}</>;
  if (days > 0) return <>{new Date(`${value}T00:00`).toLocaleDateString(undefined, DATE_STYLE)}</>;
  if (days === 0) return <span className="font-medium text-foreground">Today</span>;
  return <span className="rounded-md bg-warning/10 px-1.5 py-0.5 text-warning">Overdue · {-days === 1 ? "1 day" : `${-days} days`}</span>;
}
const entriesWord = (n: number) => `${n} ${n === 1 ? "entry" : "entries"}`;
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

const answersFor = (values: Record<string, string>) =>
  Object.fromEntries(Object.entries(values).map(([k, v]) => [k, toAnswer(fieldByKey(k) ?? STAGE_FIELD, v)]));

// A view choice only (allowed in browser storage); the page works the same when storage is off.
function savedHidden(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(COLUMNS_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((k): k is string => typeof k === "string" && k !== CARD_TITLE) : [];
  } catch {
    return [];
  }
}

type Bulk = { verb: string; at: number; total: number; waiting: boolean };
type Confirm = { kind: "delete" } | { kind: "stage"; stage: string };

export default function App() {
  const [state, dispatch] = useReducer(reducer, { status: "loading", server: [], added: [], patches: {}, deleted: [] });
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Record<string, string[]>>({});
  const [dueOnly, setDueOnly] = useState(false);
  const [sort, setSort] = useState<Sort>({ key: ADDED, dir: "desc" });
  const [hidden, setHidden] = useState<string[]>(savedHidden);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulk, setBulk] = useState<Bulk | null>(null);
  // The action stays while the dialog closes, so its words don't change mid-fade.
  const [confirm, setConfirm] = useState<{ open: boolean; action: Confirm }>({ open: false, action: { kind: "delete" } });
  // The sheet keeps the entry it opened on, so a delete or a re-read underneath never swaps what it shows.
  const [sheet, setSheet] = useState<{ open: boolean; entry: Entry | null; key: number }>({ open: false, entry: null, key: 0 });

  const load = useCallback(async () => {
    dispatch({ type: "loaded", records: await readList(COLLECTION) });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Re-read while an entry the team just added hasn't shown up in the list file yet.
  useEffect(() => {
    if (!state.added.some((a) => Date.now() - a.at < KEEP_LOCAL_MS)) return;
    const timer = setTimeout(load, RELOAD_MS);
    return () => clearTimeout(timer);
  }, [state.added, state.server, load]);

  const entries = useMemo(() => entriesOf(state), [state]);
  const q = query.trim().toLowerCase();
  const found = useMemo(() => entries.filter((e) => matches(e, q)), [entries, q]);
  const shown = useMemo(
    () =>
      sortEntries(
        found.filter((e) => (!dueOnly || isDue(e)) && Object.entries(filters).every(([k, values]) => values.length === 0 || values.includes(valueOf(e, k)))),
        sort,
      ),
    [found, filters, dueOnly, sort],
  );
  const stages = useMemo(() => stagesIn(entries), [entries]);
  const filterGroups = useMemo(
    () =>
      FILTER_FIELDS.map((f) => ({
        key: f.key,
        label: f.label,
        options: f.key === STAGE ? stages.map((s) => ({ value: s.key, label: s.label })) : optionsIn(f.key, f.options ?? [], entries),
      })),
    [stages, entries],
  );
  const activeFilters = filterGroups.flatMap((g) => g.options.filter((o) => filters[g.key]?.includes(o.value)).map((o) => ({ group: g, option: o })));
  const columns = COLUMNS.filter((c) => !hidden.includes(c.key));
  const selectable = shown.filter((e) => !e.pending);
  const picked = selectable.filter((e) => selected.has(e.id));
  const allPicked = selectable.length > 0 && picked.length === selectable.length;
  const stageLabel = (key: string) => stages.find((s) => s.key === key)?.label ?? key;
  const dueCount = entries.filter(isDue).length;
  // The pipeline row counts every entry, whatever the search; a stage's button filters to it.
  const pipeline = [{ key: "", label: "All" }, ...stages].map((s) => {
    const inStage = s.key ? entries.filter((e) => stageOf(e) === s.key) : entries;
    return { ...s, count: inStage.length, total: inStage.reduce((sum, e) => sum + amountOf(e), 0) };
  });
  const stageFilter = filters[STAGE] ?? [];
  const clearAll = () => {
    setQuery("");
    setFilters({});
    setDueOnly(false);
  };

  const openSheet = (entry: Entry | null) => setSheet((s) => ({ open: true, entry, key: s.key + 1 }));
  const sortBy = (key: string) => setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === ADDED ? "desc" : "asc" }));
  const toggleFilter = (key: string, value: string) =>
    setFilters((f) => ({ ...f, [key]: f[key]?.includes(value) ? f[key].filter((v) => v !== value) : [...(f[key] ?? []), value] }));
  const toggleSelected = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  function toggleColumn(key: string) {
    const next = hidden.includes(key) ? hidden.filter((k) => k !== key) : [...hidden, key];
    setHidden(next);
    try {
      localStorage.setItem(COLUMNS_KEY, JSON.stringify(next));
    } catch {
      // Storage can be off (private windows, the chat preview); the choice just isn't remembered.
    }
  }

  // Every field of the rows shown (after search, filters and sort), whatever columns are hidden.
  function exportCsv() {
    const fields = [fieldByKey(CARD_TITLE) ?? STAGE_FIELD, STAGE_FIELD, ...FIELDS.filter((f) => f.key !== CARD_TITLE)];
    const rows = shown.map((e) => [...fields.map((f) => (f.key === STAGE ? stageLabel(stageOf(e)) : show(e.data[f.key]))), isoDay(new Date(e.createdAt))]);
    downloadCsv(`${TITLE.replace(/[\\/:*?"<>|]+/g, "-")}-${isoDay()}.csv`, toCsv([[...fields.map((f) => f.label), "Added"], ...rows]));
  }

  async function add(values: Record<string, string>): Promise<Outcome> {
    if (linkExpired()) return "expired";
    const { _gotcha, _turnstile, ...fields } = values;
    const answers = answersFor(fields);
    const sent = await sendTeamForm(FORM_URL, { ...answers, _gotcha, ...(_turnstile !== undefined && { _turnstile }) });
    if (!sent) return "failed";
    dispatch({ type: "add", id: `new-${Date.now()}`, data: answers });
    return "ok";
  }

  async function save(entry: Entry, changed: Record<string, string>): Promise<Outcome> {
    if (linkExpired()) return "expired";
    const answers = answersFor(changed);
    const before = Object.fromEntries(Object.keys(answers).map((k) => [k, entry.data[k] ?? ""]));
    dispatch({ type: "patch", id: entry.id, data: answers });
    const status = await changeEntry(FORM_URL, entry.id, answers);
    if (status === 200) return "ok";
    dispatch({ type: "patch", id: entry.id, data: before });
    return status === 403 ? "expired" : "failed";
  }

  async function remove(entry: Entry): Promise<Outcome> {
    if (linkExpired()) return "expired";
    dispatch({ type: "delete", id: entry.id });
    const status = await deleteEntry(FORM_URL, entry.id);
    if (status === 200 || status === 404) return "ok";
    dispatch({ type: "undelete", id: entry.id });
    return status === 403 ? "expired" : "failed";
  }

  async function changeStage(entry: Entry, next: string) {
    const outcome = await save(entry, { [STAGE]: next });
    if (outcome !== "ok") toast.error(outcome === "expired" ? EXPIRED : FAILED);
  }

  // One change at a time; each row updates as it lands. Refused ones stay selected so they can be tried again.
  async function runBulk(action: Confirm) {
    setConfirm((c) => ({ ...c, open: false }));
    if (linkExpired()) return void toast.error(EXPIRED);
    const targets = picked;
    const answers = action.kind === "stage" ? answersFor({ [STAGE]: action.stage }) : {};
    const failed: string[] = [];
    let expired = false;
    for (const [i, entry] of targets.entries()) {
      setBulk({ verb: action.kind === "delete" ? "Deleting" : "Updating", at: i + 1, total: targets.length, waiting: false });
      let status = 0;
      for (let attempt = 0; attempt <= RETRIES; attempt++) {
        status = action.kind === "delete" ? await deleteEntry(FORM_URL, entry.id) : await changeEntry(FORM_URL, entry.id, answers);
        if (status !== 429 || attempt === RETRIES) break;
        setBulk((b) => b && { ...b, waiting: true });
        await sleep(RETRY_MS);
        setBulk((b) => b && { ...b, waiting: false });
      }
      if (status === 403) {
        expired = true;
        failed.push(...targets.slice(i).map((t) => t.id));
        break;
      }
      if (status === 200 || (action.kind === "delete" && status === 404)) {
        dispatch(action.kind === "delete" ? { type: "delete", id: entry.id } : { type: "patch", id: entry.id, data: answers });
      } else {
        failed.push(entry.id);
      }
    }
    setBulk(null);
    setSelected(new Set(failed));
    if (expired) toast.error(EXPIRED);
    else if (failed.length) toast.error(`${entriesWord(failed.length)} didn't save. They're still selected; try again in a moment.`);
  }

  const slowNote = (n: number) => (n > PER_MINUTE ? ` ${n} changes take about ${Math.ceil(n / PER_MINUTE)} minutes.` : "");
  const stickyTitle = TEAM_EDITS ? "left-12" : "left-0";

  return (
    <div className="flex min-h-svh flex-col gap-4 px-4 py-6 md:px-8 md:py-8">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-words md:text-3xl">{TITLE}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{state.status === "ready" ? entriesWord(entries.length) : " "}</p>
          {!TEAM_EDITS && <p className="text-sm text-muted-foreground">Entries are added and changed in Limi.</p>}
        </div>
        {TEAM_EDITS && (
          <Button onClick={() => openSheet(null)} className="shrink-0">
            <PlusIcon />
            Add
          </Button>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 basis-full sm:flex-1 sm:basis-60">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Search" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
        </div>
        {FOLLOW_UP && (
          <Button variant={dueOnly ? "secondary" : "outline"} aria-pressed={dueOnly} onClick={() => setDueOnly((d) => !d)}>
            <ClockIcon />
            Follow-ups due
            <span className="text-muted-foreground tabular-nums">{dueCount}</span>
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <FilterIcon />
              Filter
              {activeFilters.length > 0 && <Badge className="tabular-nums">{activeFilters.length}</Badge>}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            {filterGroups.map((g, i) => (
              <div key={g.key}>
                {i > 0 && <DropdownMenuSeparator />}
                <DropdownMenuLabel>{g.label}</DropdownMenuLabel>
                {g.options.map((o) => (
                  <DropdownMenuCheckboxItem
                    key={o.value}
                    checked={filters[g.key]?.includes(o.value) ?? false}
                    onCheckedChange={() => toggleFilter(g.key, o.value)}
                    onSelect={(e) => e.preventDefault()}
                  >
                    {o.label}
                    <span className="ml-auto text-muted-foreground tabular-nums">{found.filter((e) => valueOf(e, g.key) === o.value).length}</span>
                  </DropdownMenuCheckboxItem>
                ))}
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <ColumnsIcon />
              Columns
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            {COLUMNS.slice(1).map((c) => (
              <DropdownMenuCheckboxItem key={c.key} checked={!hidden.includes(c.key)} onCheckedChange={() => toggleColumn(c.key)} onSelect={(e) => e.preventDefault()}>
                {c.label}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="outline" onClick={exportCsv} disabled={shown.length === 0} title="Download the rows shown as a CSV file, with every field, hidden columns included">
          <DownloadIcon />
          Export
        </Button>
      </div>

      {state.status === "ready" && entries.length > 0 && (
        // Scrolls inside its own row on a narrow screen, never the page.
        <div className="-mx-4 overflow-x-auto px-4 md:-mx-8 md:px-8" role="group" aria-label="Pipeline">
          <div className="flex w-max gap-2">
            {pipeline.map((s) => {
              const active = s.key ? stageFilter.length === 1 && stageFilter[0] === s.key : stageFilter.length === 0;
              return (
                <Button
                  key={s.key || "all"}
                  variant={active ? "secondary" : "outline"}
                  aria-pressed={active}
                  aria-label={`${s.label}: ${s.count}${VALUE ? `, ${money(s.total)}` : ""}`}
                  onClick={() => setFilters((f) => ({ ...f, [STAGE]: s.key && !active ? [s.key] : [] }))}
                  className="h-auto min-w-28 flex-col items-start gap-0.5 px-3 py-2"
                >
                  <span className="flex w-full justify-between gap-4 text-xs font-normal text-muted-foreground">
                    {s.label}
                    {VALUE && <span className="tabular-nums">{s.count}</span>}
                  </span>
                  <span className="text-base font-semibold tabular-nums">{VALUE ? money(s.total) : s.count}</span>
                </Button>
              );
            })}
          </div>
        </div>
      )}

      {activeFilters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeFilters.map(({ group, option }) => (
            <Button
              key={`${group.key}:${option.value}`}
              variant="secondary"
              size="sm"
              aria-label={`Remove filter ${group.label}: ${option.label}`}
              onClick={() => toggleFilter(group.key, option.value)}
            >
              <span className="text-muted-foreground">{group.label}:</span> {option.label}
              <XIcon />
            </Button>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setFilters({});
              setDueOnly(false);
            }}
          >
            Clear
          </Button>
        </div>
      )}

      {TEAM_EDITS && (picked.length > 0 || bulk) && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/60 px-3 py-2">
          {bulk ? (
            <p role="status" className="py-2 text-sm font-medium">
              {bulk.verb} {bulk.at} of {bulk.total}
              {bulk.waiting && <span className="font-normal text-muted-foreground"> · waiting a moment (5 changes a minute)</span>}
            </p>
          ) : (
            <>
              <p className="text-sm font-medium">{picked.length} selected</p>
              <Select value="" onValueChange={(stage) => setConfirm({ open: true, action: { kind: "stage", stage } })}>
                <SelectTrigger size="sm" aria-label="Change stage of the selected entries">
                  <SelectValue placeholder="Change stage" />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map((s) => (
                    <SelectItem key={s.key} value={s.key}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="destructive" size="sm" onClick={() => setConfirm({ open: true, action: { kind: "delete" } })}>
                Delete
              </Button>
              <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label="Clear selection" onClick={() => setSelected(new Set())}>
                <XIcon />
              </Button>
            </>
          )}
        </div>
      )}

      {state.status === "loading" && (
        <div className="grid gap-px overflow-hidden rounded-xl border bg-border" aria-busy="true" aria-label="Loading entries">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-12 bg-card">
              <div className="mx-4 mt-4 h-4 w-1/3 rounded bg-muted motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      )}

      {state.status === "error" && (
        <Card className="items-center px-6 py-10 text-center">
          <p className="font-medium">We couldn't load the list.</p>
          <p className="text-sm text-muted-foreground">Check your connection, then try again.</p>
          <Button
            variant="outline"
            onClick={() => {
              dispatch({ type: "loading" });
              load();
            }}
          >
            Try again
          </Button>
        </Card>
      )}

      {state.status === "ready" && entries.length === 0 && (
        <Card className="items-center px-6 py-12 text-center">
          <p className="font-medium">No entries yet.</p>
          {TEAM_EDITS ? (
            <Button onClick={() => openSheet(null)}>
              <PlusIcon />
              Add the first one
            </Button>
          ) : (
            <p className="max-w-sm text-sm text-muted-foreground">Ask Limi in chat to add the first one.</p>
          )}
        </Card>
      )}

      {state.status === "ready" && entries.length > 0 && shown.length === 0 && (
        <Card className="items-center px-6 py-10 text-center">
          <p className="font-medium">Nothing matches.</p>
          <Button variant="outline" onClick={clearAll}>
            Clear search and filters
          </Button>
        </Card>
      )}

      {state.status === "ready" && shown.length > 0 && (
        // The table scrolls sideways inside this box, never the page; the first column stays put.
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow className="hover:bg-transparent">
                {TEAM_EDITS && (
                  <TableHead className="sticky left-0 z-10 w-12 min-w-12 bg-muted p-0">
                    <div className="flex justify-center">
                      <Checkbox
                        aria-label="Select all shown"
                        checked={allPicked ? true : picked.length > 0 ? "indeterminate" : false}
                        disabled={!!bulk}
                        onCheckedChange={() => setSelected(allPicked ? new Set() : new Set(selectable.map((e) => e.id)))}
                      />
                    </div>
                  </TableHead>
                )}
                {columns.map((c, i) => (
                  <TableHead
                    key={c.key}
                    aria-sort={sort.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}
                    className={`px-2 ${i === 0 ? `sticky ${stickyTitle} z-10 bg-muted` : ""}`}
                  >
                    <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" onClick={() => sortBy(c.key)}>
                      {c.label}
                      {sort.key !== c.key ? <ArrowUpDownIcon className="opacity-40" /> : sort.dir === "asc" ? <ArrowUpIcon /> : <ArrowDownIcon />}
                    </Button>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((e) => {
                const name = show(e.data[CARD_TITLE]);
                const isPicked = selected.has(e.id);
                return (
                  <TableRow
                    key={e.id}
                    data-state={isPicked ? "selected" : undefined}
                    // A link, the stage picker or the checkbox does its own thing; anywhere else opens the entry.
                    onClick={(ev) => !(ev.target as HTMLElement).closest("a") && openSheet(e)}
                    className="group cursor-pointer hover:bg-muted"
                  >
                    {TEAM_EDITS && (
                      <TableCell
                        className="sticky left-0 z-10 w-12 min-w-12 bg-card p-0 transition-colors group-hover:bg-muted group-data-[state=selected]:bg-muted"
                        onClick={(ev) => ev.stopPropagation()}
                      >
                        <div className="flex justify-center">
                          <Checkbox aria-label={`Select ${name || "this entry"}`} checked={isPicked} disabled={e.pending || !!bulk} onCheckedChange={() => toggleSelected(e.id)} />
                        </div>
                      </TableCell>
                    )}
                    <TableCell className={`sticky ${stickyTitle} z-10 max-w-64 min-w-36 bg-card px-4 py-1.5 max-md:max-w-44 max-md:px-3 whitespace-normal transition-colors group-hover:bg-muted group-data-[state=selected]:bg-muted`}>
                      <button type="button" className="flex min-h-11 w-full flex-col justify-center text-left break-words outline-none focus-visible:underline">
                        <span className="font-medium">{name || "Untitled"}</span>
                        {show(e.data[CARD_SUBTITLE]) && <span className="text-muted-foreground">{show(e.data[CARD_SUBTITLE])}</span>}
                      </button>
                    </TableCell>
                    {columns.slice(1).map((c) =>
                      c.key === STAGE ? (
                        <TableCell key={c.key} className="px-4" onClick={(ev) => ev.stopPropagation()}>
                          {e.pending ? (
                            <Badge variant="secondary">Saving</Badge>
                          ) : TEAM_EDITS ? (
                            <Select value={stageOf(e)} onValueChange={(next) => changeStage(e, next)} disabled={!!bulk}>
                              <SelectTrigger size="sm" aria-label={`Stage for ${name || "this entry"}`}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {optionsOf(STAGE_FIELD, stageOf(e)).map((o) => (
                                  <SelectItem key={o.value} value={o.value}>
                                    {o.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <Badge variant="secondary">{stageLabel(stageOf(e))}</Badge>
                          )}
                        </TableCell>
                      ) : c.key === FOLLOW_UP ? (
                        <TableCell key={c.key} className="px-4 text-muted-foreground tabular-nums">
                          <FollowUp value={show(e.data[c.key])} />
                        </TableCell>
                      ) : c.key === VALUE ? (
                        <TableCell key={c.key} className="px-4 text-muted-foreground tabular-nums">
                          {show(e.data[c.key]) && money(amountOf(e))}
                        </TableCell>
                      ) : c.key === ADDED ? (
                        <TableCell key={c.key} className="px-4 text-muted-foreground tabular-nums">
                          {formatDate(e.createdAt)}
                        </TableCell>
                      ) : (
                        <TableCell key={c.key} className="max-w-56 truncate px-4 text-muted-foreground">
                          <FieldLink field={fieldByKey(c.key) ?? STAGE_FIELD} value={show(e.data[c.key])} name={name} />
                        </TableCell>
                      ),
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <AlertDialog open={confirm.open} onOpenChange={(open) => setConfirm((c) => ({ ...c, open }))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm.action.kind === "stage" ? `Move ${entriesWord(picked.length)} to ${stageLabel(confirm.action.stage)}?` : `Delete ${entriesWord(picked.length)}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm.action.kind === "stage" ? "Each one changes in turn." : "They are gone for good once deleted."}
              {slowNote(picked.length)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant={confirm.action.kind === "stage" ? "default" : "destructive"} onClick={() => runBulk(confirm.action)}>
              {confirm.action.kind === "stage" ? "Move" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <EntrySheet
        key={sheet.key}
        open={sheet.open}
        entry={sheet.entry}
        existing={entries}
        onOpenEntry={openSheet}
        onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        onAdd={add}
        onSave={save}
        onDelete={remove}
      />
    </div>
  );
}
