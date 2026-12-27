import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createHashRouter, RouterProvider } from "react-router";
import App from "@/App";
import { Toaster } from "@/components/ui/sonner";
import { FORM_URL, TEAM_EDITS, THEME, TITLE, TURNSTILE_KEY } from "@/config";
import { loadTurnstile } from "@/lib/turnstile";
import "@/index.css";

document.title = TITLE;
// Shows up in the headless check, so a build with the placeholder never ships.
if (TEAM_EDITS && !/^https?:\/\//.test(FORM_URL)) console.error("Set FORM_URL in src/config.ts to the formUrl from Limi:set_site_collection.");

const font = document.createElement("link");
font.rel = "stylesheet";
font.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(THEME.font)}:wght@400;500;600&display=swap`;
if (THEME.font) document.head.append(font);

const root = document.documentElement.style;
root.setProperty("--brand-font", THEME.font ? `"${THEME.font}"` : "ui-sans-serif");
if (THEME.primary) root.setProperty("--primary", THEME.primary);
if (THEME.primaryForeground) root.setProperty("--primary-foreground", THEME.primaryForeground);
if (THEME.radius) root.setProperty("--radius", THEME.radius);

if (TURNSTILE_KEY) loadTurnstile();

const router = createHashRouter([{ path: "/", element: <App /> }]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
    <Toaster />
  </StrictMode>,
);
