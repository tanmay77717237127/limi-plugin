// Every icon comes from here: Hugeicons (free Stroke Rounded set), the same glyphs as the Limi app.
// Need another one? Add one line, mapping a plain name to the closest glyph by meaning.
import type { ComponentProps } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon,
  ArrowDown01Icon,
  ArrowDown02Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  ArrowUp02Icon,
  ArrowUpDownIcon as ArrowUpDownGlyph,
  CallIcon,
  CheckIcon as CheckGlyph,
  Clock01Icon,
  Download01Icon,
  ExclamationMarkIcon,
  ExternalLinkIcon as ExternalLinkGlyph,
  FilterHorizontalIcon,
  LayoutThreeColumnIcon,
  Mail01Icon,
  MinusIcon as MinusGlyph,
  PlusIcon as PlusGlyph,
  Search01Icon,
  XIcon as XGlyph,
} from "@hugeicons/core-free-icons";

type Glyph = ComponentProps<typeof HugeiconsIcon>["icon"];
type IconProps = Omit<ComponentProps<typeof HugeiconsIcon>, "icon">;

// A labelled icon is announced; a bare one is hidden from screen readers.
const labelled = (props: object) => Object.keys(props).some((key) => key.startsWith("aria-") || key === "role" || key === "title");

function icon(glyph: Glyph, name: string) {
  function Icon(props: IconProps) {
    return <HugeiconsIcon icon={glyph} aria-hidden={labelled(props) ? undefined : true} {...props} />;
  }
  Icon.displayName = name;
  return Icon;
}

export const AlertIcon = icon(Alert02Icon, "AlertIcon");
export const ArrowDownIcon = icon(ArrowDown02Icon, "ArrowDownIcon");
export const ArrowUpIcon = icon(ArrowUp02Icon, "ArrowUpIcon");
export const ArrowUpDownIcon = icon(ArrowUpDownGlyph, "ArrowUpDownIcon");
export const CheckIcon = icon(CheckGlyph, "CheckIcon");
export const ChevronDownIcon = icon(ArrowDown01Icon, "ChevronDownIcon");
export const ChevronRightIcon = icon(ArrowRight01Icon, "ChevronRightIcon");
export const ChevronUpIcon = icon(ArrowUp01Icon, "ChevronUpIcon");
export const ClockIcon = icon(Clock01Icon, "ClockIcon");
export const ColumnsIcon = icon(LayoutThreeColumnIcon, "ColumnsIcon");
export const DownloadIcon = icon(Download01Icon, "DownloadIcon");
export const ExclamationIcon = icon(ExclamationMarkIcon, "ExclamationIcon");
export const ExternalLinkIcon = icon(ExternalLinkGlyph, "ExternalLinkIcon");
export const FilterIcon = icon(FilterHorizontalIcon, "FilterIcon");
export const MailIcon = icon(Mail01Icon, "MailIcon");
export const MinusIcon = icon(MinusGlyph, "MinusIcon");
export const PhoneIcon = icon(CallIcon, "PhoneIcon");
export const PlusIcon = icon(PlusGlyph, "PlusIcon");
export const SearchIcon = icon(Search01Icon, "SearchIcon");
export const XIcon = icon(XGlyph, "XIcon");
