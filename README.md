# Practical GDPR Portal

Multi-tenant GDPR compliance portal for Practical GDPR clients.

## Stack
- Next.js (App Router) + TypeScript
- Supabase (Postgres, Auth) — project in eu-west-1 (Ireland)
- Row-level security keeps each client's data separate; the platform DPO (`profiles.is_dpo`) sees all clients

## Layout
- `supabase/migrations/` – database schema
- `lib/supabase/` – Supabase clients (browser/server/proxy session refresh)
- `app/login` – sign-in (invite-only, email + password)
- `app/o/[orgId]/ropa` – Records of processing with risks and actions

## Local development
```
cp .env.example .env.local
npm install
npm run dev
```
