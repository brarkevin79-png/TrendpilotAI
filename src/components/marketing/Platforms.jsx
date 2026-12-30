import { Instagram, Youtube, Facebook, Music2, Check } from "lucide-react";

const platforms = [
  { icon: Instagram, name: "Instagram Reels", state: "Live", text: "Publish Reels through the official Meta Graph API for eligible professional accounts." },
  { icon: Youtube, name: "YouTube Shorts", state: "Live", text: "Upload with title, description, tags and visibility through the YouTube Data API." },
  { icon: Facebook, name: "Facebook Pages", state: "Planned", text: "Page video publishing is next on the roadmap." },
  { icon: Music2, name: "TikTok", state: "Planned", text: "Vertical 9:16 exports are already ready for TikTok." },
];

export default function Platforms() {
  return (
    <section id="platforms" className="relative border-t border-white/[0.06] py-20 sm:py-24">
      <div className="container-x">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Supported platforms</p>
            <h2 className="mt-3 text-3xl font-semibold text-white sm:text-[2.4rem]">
              Built on official APIs, not workarounds.
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-400">
              You authorise each account yourself with OAuth. Tokens stay on the server, are refreshed automatically,
              and can be revoked from your account page at any time.
            </p>
            <ul className="mt-6 space-y-2.5">
              {[
                "Nothing publishes without your approval",
                "Daily and weekly posting limits you control",
                "Per-platform captions and hashtags",
                "Clear states when a platform is not connected",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5 text-[13.5px] text-slate-300">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {platforms.map((p) => (
              <div key={p.name} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5">
                <div className="flex items-start justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.06] text-white">
                    <p.icon className="h-5 w-5" />
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-medium ${
                      p.state === "Live"
                        ? "bg-emerald-400/10 text-emerald-300"
                        : "bg-white/[0.05] text-slate-400"
                    }`}
                  >
                    {p.state}
                  </span>
                </div>
                <h3 className="mt-4 font-heading text-[15px] font-semibold text-white">{p.name}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-400">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}