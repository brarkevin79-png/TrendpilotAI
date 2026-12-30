import { RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import StatusPill, { formatDate, formatNumber } from "@/components/app/StatusPill";
import { Button } from "@/components/ui/button";

export default function AccountRow({ account, busy, onRetry, onDisconnect, onRemove }) {
  const sandbox = account.account_type === "Sandbox";

  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 text-[12px] font-medium text-white">
            <span className="truncate">@{account.handle}</span>
            <span
              className={cn(
                "rounded-full border px-1.5 py-0.5 text-[11.5px] uppercase tracking-[0.1em]",
                sandbox
                  ? "border-violet-400/30 bg-violet-400/10 text-violet-200"
                  : "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
              )}
            >
              {sandbox ? "Sandbox" : "Live"}
            </span>
          </p>
          <p className="mt-0.5 text-[12px] text-slate-500">
            {account.channel_name || "—"}
            {sandbox ? ` · ${formatNumber(account.followers || 0)} followers` : ""}
            {` · added ${formatDate(account.connected_at || account.created_date)}`}
          </p>
        </div>
        <StatusPill value={account.status} />
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {!sandbox && account.status !== "Connected" && (
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => onRetry(account)}
            className="min-h-11 rounded-md px-3 text-[12px] text-amber-200 hover:bg-amber-400/10"
          >
            <RotateCcw className="mr-1 h-3 w-3" /> Retry authorization
          </Button>
        )}
        {account.status !== "Disconnected" && (
          <Button
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => onDisconnect(account)}
            className="min-h-11 rounded-md px-3 text-[12px] text-slate-300 hover:bg-white/[0.06]"
          >
            <ShieldCheck className="mr-1 h-3 w-3" /> Disconnect
          </Button>
        )}
        <button
          type="button"
          onClick={() => onRemove(account)}
          className="ml-auto inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-slate-600 hover:bg-rose-500/10 hover:text-rose-300"
          aria-label="Remove account"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}