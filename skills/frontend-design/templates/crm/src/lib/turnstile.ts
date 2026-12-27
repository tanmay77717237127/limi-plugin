// Cloudflare's invisible bot check, rendered from code (SKILL.md). The key is public, unlike a secret.
import { useEffect, useRef } from "react";

type Turnstile = {
  render(el: HTMLElement, o: { sitekey: string }): string;
  getResponse(id: string): string | undefined;
  reset(id: string): void;
  remove(id: string): void;
};
const ts = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

export function loadTurnstile() {
  const script = document.createElement("script");
  script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
  script.defer = true;
  document.head.append(script);
}

export function useTurnstile(siteKey: string) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<string | null>(null);
  useEffect(() => {
    if (!siteKey) return;
    const start = () => {
      if (!id.current && box.current && ts()) id.current = ts()!.render(box.current, { sitekey: siteKey });
      return !!id.current;
    };
    const wait = start() ? undefined : setInterval(() => start() && clearInterval(wait), 200);
    return () => {
      clearInterval(wait);
      if (id.current) ts()?.remove(id.current);
      id.current = null;
    };
  }, [siteKey]);
  return {
    box,
    token: () => (id.current && ts()?.getResponse(id.current)) || "",
    reset: () => {
      if (id.current) ts()?.reset(id.current);
    },
  };
}
