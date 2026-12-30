export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/[0.12] bg-white/[0.015] px-6 py-12 text-center">
      {Icon && (
        <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-white/[0.05] text-brand">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <h3 className="mt-4 font-heading text-[15px] font-semibold text-white">{title}</h3>
      {description && <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-slate-400">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}