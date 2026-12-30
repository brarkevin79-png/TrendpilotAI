import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, LogOut, Menu, Plus, Sparkles, X } from "lucide-react";
import { isNativeApp } from "@/lib/nativeApp";
import Logo from "@/components/brand/Logo";
import { useAuth } from "@/lib/AuthContext";
import { workspaceQuery } from "@/lib/workspace";
import { ADMIN_ITEM, MOBILE_TABS, NAV_GROUPS } from "@/components/app/nav";
import { getPlan } from "@/lib/plans";
import UsageMeter from "@/components/app/UsageMeter";
import { cn } from "@/lib/utils";

function NavLink({ item, active, onNavigate }) {
  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      className={cn(
        "group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] transition-all duration-200",
        active
          ? "bg-gradient-to-r from-brand/25 via-brand/10 to-transparent text-white shadow-[inset_0_0_0_1px_hsl(var(--brand)/0.28)]"
          : "text-slate-400 hover:translate-x-0.5 hover:bg-white/[0.04] hover:text-slate-100",
      )}
    >
      <item.icon className={cn("h-4 w-4 shrink-0", active ? "text-brand" : "text-slate-500 group-hover:text-slate-300")} />
      <span className="truncate">{item.label}</span>
      {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand" />}
    </Link>
  );
}

export default function AppShell() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const [native, setNative] = useState(false);
  const { data } = useQuery(workspaceQuery);

  // Screen transitions are a store-app behaviour only.
  useEffect(() => setNative(isNativeApp()), []);

  // The server resolves the plan, including the owner's unbilled access.
  const plan = data?.plan || getPlan(data?.subscription?.plan);
  const usage = data?.usage || {};
  const groups = user?.role === "admin" ? [...NAV_GROUPS, { label: "System", items: [ADMIN_ITEM] }] : NAV_GROUPS;

  const isActive = (to) => location.pathname === to || (to !== "/dashboard" && location.pathname.startsWith(`${to}/`));
  const initials = (user?.full_name || user?.email || "TP").slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-[#070B18]">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-white/[0.06] bg-[#060A15] lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link to="/dashboard">
            <Logo size="sm" />
          </Link>
        </div>

        <div className="px-3 pb-3">
          <Link
            to="/studio"
            className="btn-glow flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] px-3 py-2.5 text-[12.5px] font-semibold text-white transition-transform hover:brightness-110 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" /> New video
          </Link>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
          {groups.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-600">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavLink key={item.to} item={item} active={isActive(item.to)} />
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/[0.06] p-3">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-white">{plan.name} plan</span>
              {!plan.owner && plan.id !== "agency" && (
                <Link to="/billing" className="inline-flex items-center gap-0.5 text-[10.5px] font-medium text-brand hover:underline">
                  Upgrade <ChevronRight className="h-3 w-3" />
                </Link>
              )}
            </div>
            <div className="mt-2.5 space-y-2">
              <UsageMeter label="Trend searches" used={usage.trend || 0} limit={plan.limits.trends} />
              <UsageMeter label="Videos" used={usage.video || 0} limit={plan.limits.videos} />
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2.5 px-1">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-brand to-brand2 text-[11px] font-semibold text-white">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-medium text-white">{user?.full_name || "Creator"}</p>
              <p className="truncate text-[10.5px] text-slate-500">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-white/[0.05] hover:text-white"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* mobile header */}
      <header
        className="sticky top-0 z-30 flex min-h-14 items-center justify-between border-b border-white/[0.06] bg-[#070B18]/90 px-4 backdrop-blur lg:hidden"
        style={{ paddingTop: "max(0px, env(safe-area-inset-top))" }}
      >
        <Link to="/dashboard">
          <Logo size="sm" />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/billing"
            className="rounded-full border border-white/10 px-2.5 py-1 text-[10.5px] font-medium text-slate-300"
          >
            {plan.name}
          </Link>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-brand to-brand2 text-[11px] font-semibold text-white ring-2 ring-brand/40">
            {initials}
          </span>
        </div>
      </header>

      <div className="lg:pl-[248px]">
        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
          {native ? (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      {/* mobile floating tabs */}
      <nav
        className="fixed z-40 flex items-center justify-around border border-white/[0.09] bg-[#0A0F22]/95 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl lg:hidden"
        style={{
          left: "12px",
          right: "12px",
          bottom: "8px",
          borderRadius: "20px",
          paddingBottom: "max(10px, calc(env(safe-area-inset-bottom, 0px) - 8px))",
          paddingTop: "8px",
        }}
      >
        {MOBILE_TABS.map((tab) => {
          const active = isActive(tab.to);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={cn(
                "flex min-w-[56px] flex-col items-center gap-1 rounded-xl px-2 py-1 text-[10px]",
                active ? "text-white" : "text-slate-500",
              )}
            >
              <tab.icon className={cn("h-[18px] w-[18px]", active && "text-brand")} />
              {tab.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="flex min-w-[56px] flex-col items-center gap-1 rounded-xl px-2 py-1 text-[10px] text-slate-500"
        >
          <Menu className="h-[18px] w-[18px]" />
          More
        </button>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMoreOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-white/[0.08] bg-[#080D1D] p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-heading text-sm font-semibold text-white">All sections</p>
              <button type="button" onClick={() => setMoreOpen(false)} className="rounded-lg p-1.5 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {groups.flatMap((g) => g.items).map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMoreOpen(false)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border border-white/[0.06] px-3 py-3 text-[12.5px]",
                    isActive(item.to) ? "bg-brand/15 text-white" : "bg-white/[0.02] text-slate-300",
                  )}
                >
                  <item.icon className="h-4 w-4 text-slate-500" />
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => logout()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/[0.08] px-3 py-3 text-[12.5px] text-slate-300"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
              <Link
                to="/billing"
                onClick={() => setMoreOpen(false)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] px-3 py-3 text-[12.5px] font-semibold text-white"
              >
                <Sparkles className="h-4 w-4" /> {plan.name}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}