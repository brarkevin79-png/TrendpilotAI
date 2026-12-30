import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import SiteHeader from "@/components/marketing/SiteHeader";
import Hero from "@/components/marketing/Hero";
import HowItWorks from "@/components/marketing/HowItWorks";
import Features from "@/components/marketing/Features";
import Platforms from "@/components/marketing/Platforms";
import Pricing from "@/components/marketing/Pricing";
import Testimonials from "@/components/marketing/Testimonials";
import Faq from "@/components/marketing/Faq";
import SiteFooter from "@/components/marketing/SiteFooter";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TrendPilot AI — Turn trending topics into videos that grow your channel" },
      {
        name: "description",
        content:
          "TrendPilot AI discovers trending topics, writes scripts, creates faceless videos with AI narration and publishes them to Instagram Reels and YouTube Shorts.",
      },
      { property: "og:title", content: "TrendPilot AI" },
      { property: "og:description", content: "Discover Trends. Create Videos. Grow Your Channel." },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="min-h-screen bg-[#070B18]">
      <SiteHeader />
      <main>
        <Hero />
        <HowItWorks />
        <Features />
        <Platforms />
        <Pricing />
        <Testimonials />
        <Faq />

        <section className="relative overflow-hidden border-t border-white/[0.06] py-20">
          <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-[38rem] -translate-x-1/2 rounded-full bg-brand/25 blur-[110px]" />
          <div className="container-x relative text-center">
            <h2 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-[-0.03em] text-white sm:text-[2.5rem]">
              Your next video is already trending.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-slate-400">
              Create a free account, pick your niche and let TrendPilot find the first three opportunities for you.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="btn-glow h-12 w-full rounded-full bg-gradient-to-r from-[#EA580C] via-[#F97316] to-[#C2410C] px-7 font-semibold text-white hover:brightness-110 sm:w-auto"
              >
                <Link to="/register" search={{ returnTo: "/onboarding" }}>
                  Start Creating Free
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 w-full rounded-full border-white/15 bg-transparent px-6 text-white hover:bg-white/[0.06] sm:w-auto"
              >
                <Link to="/login" search={{ returnTo: "/dashboard" }}>I already have an account</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}