import { isOwner, resolvePlan } from "@/lib/plans";

export const currentMonth = () => new Date().toISOString().slice(0, 7);

export const LIMIT_KEYS = { trend: "trends", idea: "ideas", video: "videos" };

// One canonical subscription per user, even when parallel requests created more
// than one: the record linked to a live Stripe subscription wins, else the oldest.
export function pickSubscription(rows = []) {
  if (!rows.length) return null;
  const linked = rows.find((row) => row.provider_subscription_id);
  if (linked) return linked;
  return [...rows].sort((a, b) => String(a.created_date || "").localeCompare(String(b.created_date || "")))[0];
}

// Reads (or creates) the signed-in user's workspace records. Runs with the
// visitor client so ownership rules apply and created_by_id is stamped.
export async function ensureWorkspace(base44, user) {
  const [prefsList, subList] = await Promise.all([
    base44.entities.UserPreferences.filter({ created_by_id: user.id }),
    base44.entities.Subscription.filter({ created_by_id: user.id }),
  ]);

  const prefs = prefsList[0] || null;

  // The owner runs the studio with nothing billed, so no subscription is created.
  if (isOwner(user)) return { prefs, subscription: null };

  let subscription = pickSubscription(subList);

  if (!subscription) {
    await base44.entities.Subscription.create({
      plan: "free",
      status: "active",
      billing_cycle: "monthly",
      current_period_start: new Date().toISOString(),
      cancel_at_period_end: false,
    });
    // A user's first page fires several requests at once, so re-read and agree on
    // one canonical record instead of letting each request keep its own copy.
    const created = await base44.entities.Subscription.filter({ created_by_id: user.id });
    subscription = pickSubscription(created);
  }

  return { prefs, subscription };
}

export async function usageThisMonth(base44) {
  const month = currentMonth();
  const { rows = [] } = await base44.entities.AiUsage.aggregate({ query: { month }, groupBy: "kind" });
  const usage = {};
  for (const row of rows) {
    const key = row.kind;
    if (key) usage[key] = row.count || 0;
  }
  return usage;
}

export async function assertLimit(base44, user, kind) {
  const { subscription } = await ensureWorkspace(base44, user);
  const plan = resolvePlan(subscription, user);
  const limits = plan.limits;

  if (kind === "growth" && !limits.growthCoach) {
    throw new Error("The AI Growth Coach is available on Pro and Agency plans. Upgrade to unlock it.");
  }
  if (kind === "competitor" && !limits.competitor) {
    throw new Error("Competitor research is available on Pro and Agency plans. Upgrade to unlock it.");
  }

  const limitKey = LIMIT_KEYS[kind];
  if (!limitKey) return { plan, limits, used: 0, limit: null };

  const usage = await usageThisMonth(base44);
  const used = usage[kind] || 0;
  const limit = limits[limitKey];

  if (limit !== null && used >= limit) {
    throw new Error(
      `You have used all ${limit} ${limitKey} included in the ${plan.name} plan this month. Upgrade your plan to keep creating.`,
    );
  }
  return { plan, limits, used, limit };
}

export async function recordUsage(base44, kind, { model = "automatic", units = 1, ref_id = "", detail = "" } = {}) {
  return base44.entities.AiUsage.create({
    kind,
    model,
    units,
    month: currentMonth(),
    ref_id,
    detail,
  });
}

export async function logEvent(base44, { action, target_type = "", target_id = "", detail = "", status = "success" }) {
  try {
    await base44.entities.AuditLog.create({ action, target_type, target_id, detail, status });
  } catch {
    // auditing must never break the user's action
  }
}