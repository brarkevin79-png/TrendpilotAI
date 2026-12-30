# TrendPilot AI

A dark-premium SaaS starter for trend discovery, AI-assisted short-form video creation, approval-first social publishing and analytics.

## Included in this starter

- Next.js App Router + TypeScript + Tailwind dashboard
- Responsive landing page and creator workspace
- Working AI script-generation endpoint (requires an OpenAI API key)
- Demo trend endpoint, explicitly labelled as sample data
- Supabase PostgreSQL schema with user-scoped RLS policies
- Planned integration boundaries for stock footage, AI video providers, Instagram, YouTube and Stripe

> This repository is a runnable foundation, not a fully integrated production service. Social OAuth, live trend data, video rendering/provider calls, scheduled background jobs and Stripe checkout still require provider credentials and implementation. No fake publishing or analytics is presented as real.

## Requirements

- Node.js 20.9+
- npm
- Supabase project (for persistence/auth in the next implementation phase)
- OpenAI API key (for script generation)

## Run locally

```bash
npm install
cp .env.example .env.local
# Add OPENAI_API_KEY to .env.local
npm run dev
```

Open http://localhost:3000. The dashboard is at `/dashboard`.

## Supabase setup

1. Create a Supabase project.
2. Open SQL Editor and run `supabase/migrations/0001_initial.sql`.
3. Copy project URL and anon key into `.env.local`.
4. Configure authentication redirect URLs before enabling sign-in flows.

The schema includes row-level security. Never expose the service-role key in browser code. Token encryption and secure OAuth token storage must be implemented before storing provider tokens in production.

## AI script generation

`POST /api/scripts` accepts:

```json
{"topic":"AI productivity tools","niche":"Technology","duration":45}
```

It returns `title`, `script`, `caption` and `hashtags`. The API validates input and returns a clear configuration error if `OPENAI_API_KEY` is missing.

## Environment variables

See `.env.example`. Only variables prefixed with `NEXT_PUBLIC_` should ever be exposed to the browser. Keep all provider secrets server-side.

## Production checklist

- Add Supabase SSR auth, middleware and server-side authorization to every user-data route.
- Add encrypted OAuth token storage and refresh-token rotation.
- Implement official Meta and YouTube OAuth flows and verify each platform's publishing eligibility/permissions.
- Add background queue/workers for rendering and scheduled publishing; require approval before enqueueing publication.
- Integrate licensed stock media and a selected AI video provider; persist job state and asset metadata.
- Add Stripe Checkout, customer portal and signed webhook verification.
- Add rate limiting, abuse controls, observability, tests, privacy/retention policies and billing usage enforcement.

## Suggested next build sequence

1. Authentication and protected workspace.
2. Persist scripts, trends and projects in Supabase.
3. Stock-video assembly and AI video provider adapter.
4. Instagram/YouTube OAuth and approval-first publishing queue.
5. Real analytics ingestion and Stripe billing.
