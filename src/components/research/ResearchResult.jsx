import { useState } from "react";
import { Check, Copy, ExternalLink, Loader2, Trash2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import StatusPill, { formatDate } from "@/components/app/StatusPill";
import ResearchScript from "@/components/research/ResearchScript";
import { formatDuration } from "@/components/studio/durations";

const Block = ({ title, children }) => (
  <div>
    <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-brand">{title}</p>
    <div className="mt-1.5 text-[13px] leading-relaxed text-slate-300">{children}</div>
  </div>
);

const Bullets = ({ items }) => (
  <ul className="space-y-1.5">
    {items.map((item, index) => (
      <li key={`${index}-${item.slice(0, 12)}`} className="flex gap-2">
        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand/70" />
        <span className="selectable-text">{item}</span>
      </li>
    ))}
  </ul>
);

export default function ResearchResult({ research, script, scriptLoading, creating, onCreate, onDelete }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!script?.full_text) return;
    await navigator.clipboard.writeText(script.full_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="rounded-2xl border border-brand/20 bg-white/[0.02] p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-1.5">
        <StatusPill value={research.topic_type} />
        <StatusPill value={research.confidence} />
        <span className="text-[12px] text-slate-500">
          {formatDuration(research.duration)} · {formatDate(research.research_date || research.created_date)}
        </span>
      </div>
      <h2 className="mt-2 font-heading text-[17px] font-semibold leading-snug text-white">{research.topic}</h2>
      <p className="selectable-text mt-2 text-[13px] leading-relaxed text-slate-300">{research.summary}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          onClick={onCreate}
          disabled={creating || !research.script_id}
          className="btn-glow min-h-11 rounded-xl bg-gradient-to-r from-[#EA580C] to-[#C2410C] font-semibold"
        >
          {creating ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Wand2 className="mr-1.5 h-4 w-4" />}
          {creating ? "Creating project…" : "Create video project"}
        </Button>
        <Button
          variant="ghost"
          onClick={copy}
          disabled={!script?.full_text}
          className="min-h-11 rounded-xl text-slate-300 hover:bg-white/[0.06]"
        >
          {copied ? <Check className="mr-1.5 h-4 w-4 text-emerald-300" /> : <Copy className="mr-1.5 h-4 w-4" />}
          {copied ? "Copied" : "Copy script"}
        </Button>
        <Button
          variant="ghost"
          onClick={onDelete}
          className="min-h-11 rounded-xl text-slate-500 hover:bg-rose-500/10 hover:text-rose-300"
        >
          <Trash2 className="mr-1.5 h-4 w-4" /> Delete
        </Button>
      </div>

      <ResearchScript script={script} loading={scriptLoading} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {research.key_facts?.length > 0 && (
          <Block title="Verified facts">
            <Bullets items={research.key_facts} />
          </Block>
        )}
        {research.timeline?.length > 0 && (
          <Block title="Timeline">
            <Bullets items={research.timeline} />
          </Block>
        )}
        {research.key_people?.length > 0 && (
          <Block title="People involved">
            <Bullets items={research.key_people} />
          </Block>
        )}
        {research.angles?.length > 0 && (
          <Block title="Angles worth making">
            <Bullets items={research.angles} />
          </Block>
        )}
        {research.hooks?.length > 0 && (
          <Block title="Hook ideas">
            <ul className="space-y-1.5">
              {research.hooks.map((hook, index) => (
                <li key={`${index}-${hook.slice(0, 12)}`} className="selectable-text italic text-slate-300">
                  "{hook}"
                </li>
              ))}
            </ul>
          </Block>
        )}
        {research.sources?.length > 0 && (
          <Block title="Sources used">
            <ul className="space-y-1.5">
              {research.sources.map((source, index) => {
                const url = /(https?:\/\/[^\s)]+)/.exec(source)?.[1];
                return (
                  <li key={`${index}-${source.slice(0, 12)}`} className="break-words text-slate-400">
                    {url ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-start gap-1 text-brand2 hover:underline"
                      >
                        {source} <ExternalLink className="mt-1 h-3 w-3 shrink-0" />
                      </a>
                    ) : (
                      source
                    )}
                  </li>
                );
              })}
            </ul>
          </Block>
        )}
      </div>

      {research.caution_notes && (
        <div className="mt-4 rounded-xl border border-amber-400/25 bg-amber-400/[0.07] p-3">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-amber-300">Check before publishing</p>
          <p className="selectable-text mt-1 text-[13px] leading-relaxed text-amber-100/90">{research.caution_notes}</p>
        </div>
      )}
    </section>
  );
}