export default function ResearchScript({ script, loading }) {
  if (loading) {
    return <p className="mt-4 text-[12.5px] text-slate-500">Loading the script…</p>;
  }
  if (!script) return null;

  const sections = [
    { label: "Hook", value: script.hook },
    { label: "Body", value: script.body },
    { label: "Conclusion", value: script.conclusion },
    { label: "Call to action", value: script.cta },
  ].filter((section) => section.value);

  return (
    <div className="mt-4 rounded-xl border border-white/[0.07] bg-[#0A0F22] p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-brand">Generated script</p>
        <span className="text-[12px] text-slate-500">{script.word_count || 0} words</span>
      </div>
      <h3 className="mt-1.5 text-[14px] font-semibold leading-snug text-white">{script.title}</h3>
      <div className="mt-2.5 space-y-2.5">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="text-[12px] font-medium text-slate-500">{section.label}</p>
            <p className="selectable-text whitespace-pre-line text-[13px] leading-relaxed text-slate-300">{section.value}</p>
          </div>
        ))}
      </div>
      {script.source_notes && (
        <p className="mt-3 border-t border-white/[0.06] pt-2 text-[12px] leading-relaxed text-slate-500">
          Verify before publishing: {script.source_notes}
        </p>
      )}
    </div>
  );
}