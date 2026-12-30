import { useEffect } from "react";
import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { isNativeApp } from "@/lib/nativeApp";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/AuthContext";
import { Base44Scripts } from "base44:document";
import appCss from "@/index.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "TrendPilot AI — Discover Trends. Create Videos. Grow Your Channel." },
      {
        name: "description",
        content:
          "TrendPilot AI finds trending topics, writes scripts, creates faceless short-form videos and publishes them to Instagram Reels and YouTube Shorts.",
      },
      { name: "theme-color", content: "#070B18" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap",
      },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
  component: RootComponent,
});

function RootComponent() {
  // The installed shell gets native gestures, selection and transitions; the
  // website keeps exactly what it has. Runs before any navigation.
  useEffect(() => {
    if (isNativeApp()) document.documentElement.classList.add("native-app");
  }, []);

  return (
    <AuthProvider>
      <Outlet />
      <Toaster />
    </AuthProvider>
  );
}

function RootDocument({ children }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body data-react-root="true" className="min-h-screen bg-background">
        {children}
        <Base44Scripts />
        <Scripts />
      </body>
    </html>
  );
}