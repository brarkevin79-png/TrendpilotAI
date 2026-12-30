import { Link } from "@tanstack/react-router";
import Logo from "@/components/brand/Logo";

const columns = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "How it works", href: "#how-it-works" },
      { label: "Platforms", href: "#platforms" },
      { label: "Pricing", href: "#pricing" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", to: "/login" },
      { label: "Create account", to: "/register" },
      { label: "Reset password", to: "/forgot-password" },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.06] bg-[#060A15]">
      <div className="container-x py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Logo />
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-slate-400">
              Discover Trends. Create Videos. Grow Your Channel. An AI content engine for creators, small businesses
              and agencies.
            </p>
            <p className="mt-4 max-w-sm text-[11.5px] leading-relaxed text-slate-600">
              TrendPilot AI does not guarantee views, subscribers or revenue. All AI output should be reviewed before
              publishing.
            </p>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">{col.title}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.label}>
                    {l.to ? (
                      <Link
                        to={l.to}
                        search={l.to === "/register" ? { returnTo: "/onboarding" } : { returnTo: "/dashboard" }}
                        className="text-[13px] text-slate-400 transition-colors hover:text-white"
                      >
                        {l.label}
                      </Link>
                    ) : (
                      <a href={l.href} className="text-[13px] text-slate-400 transition-colors hover:text-white">
                        {l.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/[0.06] pt-6 sm:flex-row sm:items-center">
          <p className="text-[11.5px] text-slate-600">© {new Date().getFullYear()} TrendPilot AI. All rights reserved.</p>
          <p className="text-[11.5px] text-slate-600">
            Instagram is a trademark of Meta. YouTube is a trademark of Google.
          </p>
        </div>
      </div>
    </footer>
  );
}