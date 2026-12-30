import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const faqs = [
  {
    q: "Do I need to show my face or film anything?",
    a: "No. TrendPilot is built for faceless channels: AI narration reads your script over generated or licensed visuals, with subtitles burned in. You can replace any scene before publishing.",
  },
  {
    q: "Where does the trend data come from?",
    a: "Trend research runs against live public sources through our AI research layer. Each topic shows its source and research date, and every metric is labelled as measured or as an AI estimate. We never invent search volumes or engagement figures.",
  },
  {
    q: "Can it publish to Instagram and YouTube for me?",
    a: "Yes, once you connect your own accounts through the official Google and Meta authorisation flows. Nothing publishes without your explicit approval, and you can pause or cancel any scheduled post.",
  },
  {
    q: "Which Instagram accounts are eligible?",
    a: "Instagram professional accounts (Business or Creator) linked to a Facebook Page can publish Reels through the official Graph API. Personal accounts cannot, and we never ask for your Instagram password.",
  },
  {
    q: "How do the AI usage limits work?",
    a: "Each plan includes a monthly number of trend searches, ideas and rendered videos. Usage is counted on the server, so the limits apply everywhere. You can see your remaining usage in Settings.",
  },
  {
    q: "Can I cancel or delete my data?",
    a: "You can downgrade or cancel at any time from Billing, and delete your account and its content from Settings. Disconnecting a social account revokes our stored tokens for that platform.",
  },
];

export default function Faq() {
  return (
    <section id="faq" className="relative border-t border-white/[0.06] py-20 sm:py-24">
      <div className="container-x grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">FAQ</p>
          <h2 className="mt-3 text-3xl font-semibold text-white sm:text-[2.4rem]">Questions, answered.</h2>
          <p className="mt-4 max-w-sm text-[14.5px] leading-relaxed text-slate-400">
            Still unsure? Start on the free plan and run one trend search before you decide.
          </p>
        </div>

        <Accordion type="single" collapsible className="w-full">
          {faqs.map((f, i) => (
            <AccordionItem key={f.q} value={`item-${i}`} className="border-white/[0.08]">
              <AccordionTrigger className="text-left text-[14px] font-medium text-white hover:no-underline">
                {f.q}
              </AccordionTrigger>
              <AccordionContent className="text-[13.5px] leading-relaxed text-slate-400">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}