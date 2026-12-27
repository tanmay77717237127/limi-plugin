import { CURRENCY, FIELDS, STAGE, STAGES, VALUE, type Field } from "@/config";
import type { Value } from "@/lib/site-data";

export type Entry = { id: string; createdAt: string; data: Record<string, Value | undefined>; pending?: boolean };

export const STAGE_FIELD: Field = { key: STAGE, label: "Stage", type: "select" };

// Values arrive from the team, from Limi chat and from visitors: always shown as text, never as HTML.
export function show(value: Value | undefined): string {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}

// A link only when it is safe: mailto and tel built from checked text, web links only for http and https.
export function safeHref(type: Field["type"], value: string): string | null {
  const v = value.trim();
  if (type === "email") return /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]+$/.test(v) ? `mailto:${v}` : null;
  if (type === "tel") {
    const digits = v.replace(/[^\d+]/g, "");
    return digits.replace(/\D/g, "").length >= 5 ? `tel:${digits}` : null;
  }
  if (type === "url") {
    try {
      const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(v) ? v : `https://${v}`);
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
    } catch {
      return null;
    }
  }
  return null;
}

// Missing stage: the first one. An unknown stage gets its own filter under its raw name, so nothing disappears.
export const stageOf = (entry: Entry) => show(entry.data[STAGE]) || STAGES[0].key;

export function stagesIn(entries: Entry[]) {
  const known = new Set(STAGES.map((s) => s.key));
  const extra = [...new Set(entries.map(stageOf))].filter((k) => !known.has(k)).map((k) => ({ key: k, label: k }));
  return [...STAGES, ...extra];
}

export const matches = (entry: Entry, query: string) =>
  !query || Object.values(entry.data).some((v) => show(v).toLowerCase().includes(query));

// A number field is saved as a number, so Limi can add them up; everything else as trimmed text.
export function toAnswer(field: Field, raw: string): string | number {
  const text = raw.trim();
  return field.type === "number" && text !== "" && Number.isFinite(Number(text)) ? Number(text) : text;
}

// Local calendar day as YYYY-MM-DD, the shape a date input saves.
export const isoDay = (date = new Date()) => date.toLocaleDateString("en-CA");

// Whole days from today to a YYYY-MM-DD date: 0 today, negative overdue; null when it isn't a date.
export function daysUntil(value: string, today = isoDay()): number | null {
  const day = (text: string) => (/^\d{4}-\d{2}-\d{2}$/.test(text) ? Date.UTC(+text.slice(0, 4), +text.slice(5, 7) - 1, +text.slice(8, 10)) : NaN);
  const diff = (day(value) - day(today)) / 86_400_000;
  return Number.isNaN(diff) ? null : diff;
}

// Notes are lines of "YYYY-MM-DD: text", newest first; a line saved some other way (from chat) shows without a date.
export function noteLines(notes: string) {
  return notes
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => {
      const dated = /^(\d{4}-\d{2}-\d{2}): (.*)$/.exec(line);
      return dated ? { date: dated[1], text: dated[2] } : { date: "", text: line };
    });
}

// Throws on an unknown currency code on purpose: the headless check shows it as a page error.
const currency = VALUE ? new Intl.NumberFormat(undefined, { style: "currency", currency: CURRENCY, maximumFractionDigits: 0 }) : null;
export const money = (n: number) => (currency ? currency.format(n) : String(n));
export const amountOf = (entry: Entry) => {
  const n = Number(show(entry.data[VALUE]));
  return VALUE && show(entry.data[VALUE]) !== "" && Number.isFinite(n) ? n : 0;
};

export const fieldByKey = (key: string) => [...FIELDS, STAGE_FIELD].find((f) => f.key === key);

// RFC 4180: every cell quoted, inner quotes doubled, CRLF rows. OWASP CSV injection: a cell a spreadsheet would run
// as a formula (= + - @ tab CR) gets a leading '.
const csvCell = (text: string) => `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
export const toCsv = (rows: string[][]) => rows.map((row) => row.map(csvCell).join(",")).join("\r\n");

// Built in the browser, nothing sent anywhere. The BOM lets Excel read UTF-8 names correctly.
export function downloadCsv(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
