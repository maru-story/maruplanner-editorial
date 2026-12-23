# maruplanner-editorial

AI Editorial Wedding Invitation (Maruplanner v1) — Turborepo monorepo (`maruplanner.my.id/<slug>`).

## Workspace Layout

- `packages/design-tokens` (`@maruplanner/design-tokens`) — Zod v1 design token schemas, TypeScript types, and default sample preset (`DEFAULT_DESIGN_TOKENS_V1`).
- `apps/studio` — Quiz Funnel deployable (Next.js App Router, local port `3001`).
- `apps/editorial` — Editorial Renderer deployable (Next.js App Router, local port `3002`, ISR-ready `/[eventSlug]` & `/[eventSlug]/[guestSlug]` + dynamic `/preview/[previewToken]`).

## Commands

```bash
pnpm install
pnpm dev         # Starts studio (:3001) and editorial (:3002)
pnpm build       # Builds all packages and apps
pnpm typecheck   # Runs TypeScript checks across workspaces
pnpm lint        # Runs ESLint across workspaces
pnpm test        # Runs unit tests across workspaces
```

## API Wiring

Both apps connect read-only to the existing `wedding-ecosystem` Fastify API (`NEXT_PUBLIC_API_URL`, default `http://localhost:4000`) via `GET /health`.
