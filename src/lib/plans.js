// Single source of truth for plans, prices and enforced usage limits.
// Prices are display values; server-side limits are checked in src/lib/plan-guard.server.js.
export const PLANS = [
  {
    id: "free",
    name: "Free",
    tagline: "Test the workflow",
    monthly: 0,
    annual: 0,
    highlight: false,
    features: [
      "5 trend searches / month",
      "3 video ideas / month",
      "1 AI-generated video / month",
      "1 connected social account",
      "Manual publishing",
    ],
    limits: { trends: 5, ideas: 3, videos: 1, accounts: 1, growthCoach: false, competitor: false, scheduling: false, analytics: "basic" },
  },
  {
    id: "creator",
    name: "Creator",
    tagline: "For solo creators",
    monthly: 19,
    annual: 190,
    highlight: true,
    features: [
      "50 trend searches / month",
      "15 AI videos / month",
      "AI scripts and narration",
      "1 YouTube + 1 Instagram account",
      "Scheduling and basic analytics",
    ],
    limits: { trends: 50, ideas: 60, videos: 15, accounts: 2, growthCoach: false, competitor: false, scheduling: true, analytics: "basic" },
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "For growing channels",
    monthly: 39,
    annual: 390,
    highlight: false,
    features: [
      "40 AI videos / month",
      "Advanced trend research",
      "AI Growth Coach",
      "Competitor research",
      "Up to 5 connected accounts",
    ],
    limits: { trends: 200, ideas: 200, videos: 40, accounts: 5, growthCoach: true, competitor: true, scheduling: true, analytics: "advanced" },
  },
  {
    id: "agency",
    name: "Agency",
    tagline: "For teams and clients",
    monthly: 99,
    annual: 990,
    highlight: false,
    features: [
      "120 AI videos / month",
      "Multiple brands and client profiles",
      "Up to 15 connected accounts",
      "Shared content calendar",
      "Team collaboration and higher limits",
    ],
    limits: { trends: 600, ideas: 600, videos: 120, accounts: 15, growthCoach: true, competitor: true, scheduling: true, analytics: "advanced" },
  },
];

export const getPlan = (id) => PLANS.find((p) => p.id === id) || PLANS[0];

export const formatPrice = (plan, cycle = "monthly") => {
  if (plan.monthly === 0) return "Free";
  const amount = cycle === "annual" ? plan.annual : plan.monthly;
  return `CA$${amount}`;
};

// The studio owner's own account (any admin) runs the whole studio with nothing
// billed. A null limit means unlimited everywhere it is read.
export const OWNER_PLAN = {
  id: "owner",
  name: "Owner",
  tagline: "Full studio access",
  monthly: 0,
  annual: 0,
  highlight: false,
  owner: true,
  features: [
    "Unlimited trends, ideas and videos",
    "Every AI feature, Growth Coach and competitor research",
    "Unlimited connected accounts",
    "No billing",
  ],
  limits: {
    trends: null,
    ideas: null,
    videos: null,
    accounts: null,
    growthCoach: true,
    competitor: true,
    scheduling: true,
    analytics: "advanced",
  },
};

export const isOwner = (user) => user?.role === "admin";

export const resolvePlan = (subscription, user) => (isOwner(user) ? OWNER_PLAN : getPlan(subscription?.plan));

export const limitText = (value) => (value === null || value === undefined ? "unlimited" : value);