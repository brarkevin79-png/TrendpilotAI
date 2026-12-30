import { secrets } from "base44:runtime";

const API = "https://api.stripe.com/v1";
const STRIPE_VERSION = "2025-10-29.clover";

// Server-owned catalog: the only prices a checkout or plan switch may use.
export const PRICE_IDS = {
  creator_monthly: "price_1UqTaH5HnJpJmqZluTT2WSgZ",
  creator_annual: "price_1UqTaH5HnJpJmqZl86aL7mRX",
  pro_monthly: "price_1UqTaH5HnJpJmqZl77qjxu26",
  pro_annual: "price_1UqTaH5HnJpJmqZlq8J7zrf8",
  agency_monthly: "price_1UqTaH5HnJpJmqZlD2FlSj6Q",
  agency_annual: "price_1UqTaI5HnJpJmqZlEc1YB9uY",
};

const BY_PRICE = Object.fromEntries(
  Object.entries(PRICE_IDS).map(([key, id]) => {
    const [plan, billing_cycle] = key.split("_");
    return [id, { plan, billing_cycle }];
  }),
);

export const priceFor = (plan, cycle) => PRICE_IDS[`${plan}_${cycle}`] || null;
export const planFromPrice = (priceId) => BY_PRICE[priceId] || null;
export const stripeAppId = () => secrets.get("BASE44_APP_ID") || "";

export async function stripeRequest(path, form) {
  const key = secrets.get("STRIPE_SECRET_KEY");
  if (!key) throw new Error("Payments are not configured yet.");

  const response = await fetch(API + path, {
    method: form ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      "Stripe-Version": STRIPE_VERSION,
      ...(form
        ? { "Content-Type": "application/x-www-form-urlencoded", "Idempotency-Key": crypto.randomUUID() }
        : {}),
    },
    body: form ? form.toString() : undefined,
  });

  const json = await response.json();
  if (!response.ok) throw new Error(json?.error?.message || `Stripe request failed (${response.status}).`);
  return json;
}

// Verifies the Stripe-Signature header with HMAC-SHA256 over "<timestamp>.<body>".
export async function verifyStripeSignature(rawBody, signatureHeader) {
  const secret = secrets.get("STRIPE_WEBHOOK_SECRET");
  if (!secret || !signatureHeader) return false;

  const parts = {};
  for (const piece of signatureHeader.split(",")) {
    const [key, value] = piece.split("=");
    if (key && value) parts[key] = value;
  }
  if (!parts.t || !parts.v1) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(`${parts.t}.${rawBody}`));
  const digest = [...new Uint8Array(mac)].map((byte) => byte.toString(16).padStart(2, "0")).join("");

  if (digest.length !== parts.v1.length) return false;
  let diff = 0;
  for (let i = 0; i < digest.length; i += 1) diff |= digest.charCodeAt(i) ^ parts.v1.charCodeAt(i);
  return diff === 0;
}