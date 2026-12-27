import type { ComponentType, CSSProperties } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { CheckIcon, ExclamationIcon, XIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

// A white glyph on a solid disc: shape and colour together, so the kind of toast never rests on colour alone.
function StatusDisc({ icon: Glyph, fill, flip }: { icon: ComponentType<{ className?: string; strokeWidth?: number }>; fill: string; flip?: boolean }) {
  return (
    <span className={cn("flex size-4 items-center justify-center rounded-full text-white", fill)}>
      {/* !m-0 cancels sonner's 1px nudge on every icon. */}
      <Glyph className={cn("size-3 !m-0", flip && "rotate-180")} strokeWidth={2.5} />
    </span>
  );
}

const ICONS: ToasterProps["icons"] = {
  success: <StatusDisc icon={CheckIcon} fill="bg-emerald-600" />,
  error: <StatusDisc icon={XIcon} fill="bg-destructive" />,
  warning: <StatusDisc icon={ExclamationIcon} fill="bg-amber-600" />,
  // An upside-down "!" reads as an "i".
  info: <StatusDisc icon={ExclamationIcon} fill="bg-blue-600" flip />,
};

// shadcn's sonner without next-themes (a Next.js package): it follows the device's light or dark setting, like index.css.
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="system"
      position="top-center"
      // On phones sonner makes the list full width AND insets it 16px, so it ran off the screen; auto width fits it.
      className="toaster group max-[600px]:!w-auto"
      icons={ICONS}
      // Each toast fits its words (up to sonner's 356px), centred, with tighter padding and smaller text.
      toastOptions={{
        className:
          "!rounded-xl !w-fit !max-w-(--width) !inset-x-0 !mx-auto !gap-2 !px-3.5 !py-2.5 max-[600px]:!gap-1.5 max-[600px]:!px-3 max-[600px]:!py-2",
        classNames: {
          title: "!text-[13px] !leading-5",
          description: "!text-xs !leading-4 !text-muted-foreground",
          actionButton: "!h-7 !rounded-md !px-2.5 !text-xs",
        },
      }}
      // Above an open sheet or dialog, and clickable there: a modal dialog turns off clicks on the rest of the page.
      style={
        {
          zIndex: 99999,
          pointerEvents: "auto",
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as CSSProperties
      }
      {...props}
    />
  );
}

export { Toaster };
