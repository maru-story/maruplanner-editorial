# Editorial feature map

| Workspace | Surface | Purpose |
| --- | --- | --- |
| apps/studio (3001) | / | Five-step Editorial Magazine quiz in Indonesian and English, with checkout access |
| | /checkout | Choose Lite, Editorial or Signature, validate contact details and preview the invitation address |
| | /checkout/simulator | Inspect a receipt and simulate payment in development or preview |
| | /checkout/success | Verify the order and open the one-time password link |
| | /auth/set-password | Confirm password, handle expired links and show Couple CMS login instructions and the invitation address |
| apps/editorial (3002) | / and /tokens-preview | Renderer home and interactive palette, typography and curated photo preview |
| | /nadia-aris and /ayu-bima | Seven-section Editorial Magazine samples with local RSVP and Amplop Digital |
| | /preview/nadia-aris and /preview/ayu-bima | First four sections and Studio checkout link |
| | /[eventSlug], /[eventSlug]/[guestSlug], /preview/[previewToken] | Invitation, guest and preview route shells for other slugs |
| packages/design-tokens | DesignTokensV1 | Shared snake_case schema, CSS variables, contrast utilities and credited Unsplash samples |

## Studio FSD 3.1

The tier table and market settings live in market-config.ts. ID is the only accepted market. Changing the dictionary in i18n.ts keeps prices in IDR.

| API | Behavior |
| --- | --- |
| POST /v1/studio/checkout | Send a UUID Idempotency-Key, reuse it on unchanged retries and forward quiz_session_id when present. Follow pending payment_url only on HTTPS checkout.doku.com or checkout-sandbox.doku.com, or the enabled same-origin simulator with matching order and receipt. |
| POST /v1/payments/dev-mock/simulate | Requires a receipt and PAID, FAILED or EXPIRED. A retry after failure or expiry starts a new order. |
| GET /v1/studio/orders/:orderId/status | Send x-order-receipt-token by default. The client also supports a token query parameter. Cache the first paid setup token in this tab for the success page. |
| POST /v1/auth/set-password | POST exactly `{token,password}` with credentials omitted and HTTP redirects disabled. Ignore the successful response fields. Expired or used tokens return 410 TOKEN_EXPIRED_OR_USED. |

**Explicit Login Handoff** (MAR-15, b4f078b). Couple CMS owns its login. Studio ignores access_token, tenant_id, event_id and redirect_path. Buyers sign in with their checkout email and new password. Only a configured HTTPS NEXT_PUBLIC_CMS_URL without credentials enables the CTA. Studio appends /login to its origin and discards any configured path, query and fragment. Missing or unsafe settings leave bilingual instructions without a link.

NEXT_PUBLIC_APP_ENV=production or VERCEL_ENV=production always blocks simulation and local transport. Production-mode Next builds also block both unless NEXT_PUBLIC_ALLOW_DEV_MOCK=true and either NEXT_PUBLIC_APP_ENV=preview or VERCEL_ENV=preview are set. These settings are baked into client bundles at build time. Build production separately with production markers and NEXT_PUBLIC_API_URL. Never deploy the CLI verification build.

A configured API receives real requests. Network failures never switch to a simulated payment. With a blank API URL and mock permission, sessionStorage holds orders in one tab. The mock discards passwords and consumes setup tokens synchronously. It cannot enforce cross-tab uniqueness. The backend owns production authorization, pricing and provisioning.

## Editorial Magazine samples

DesignTokensV1 version 1.0.0 drives the section order. The renderer filters optional gift and message slots, then renders cover, couple, story, schedule, gallery, RSVP and closing in the supplied order. Missing or duplicated core sections restore the default order. RSVP displays the reply locally. Amplop Digital sits inside RSVP and copies fictitious account labels with manual selection on failure. Neither action contacts a backend.

Nadia and Aris use warm_intimate and intimate_modern. Ayu and Bima use bold_kinetic and grand_celebration. They share the sample date, venue and Unsplash photography. Only the full Nadia sample and the Ayu preview show the watermark. Preview has no publish action. The checkout link uses NEXT_PUBLIC_STUDIO_URL with a fallback to https://studio.maruplanner.my.id/checkout.

Only the static MAR-17 preview accepts CMS_PREVIEW_UPDATE with a validated DesignTokensV1 payload from the exact configured Studio or CMS origin (NEXT_PUBLIC_STUDIO_URL or NEXT_PUBLIC_CMS_URL). The checkout fallback grants no messaging access. Messages cannot reorder core sections or change watermark or preview access. Event lookup, persistence, entitlement and checkout handoff beyond the link remain deferred.

## Local verification and CI

Use Node 22, pnpm install --frozen-lockfile and pnpm exec playwright install chromium. Run npm run verify-editorial with verification ports 4311 and 4312 free and network access for Google Fonts and Unsplash. Set SCREENSHOT_DIR to retain full-page captures outside test-results. CI runs on pull requests and pushes to main. The first failed gate stops the run with exit 1. All four passing returns 0.

1. A temporary workspace excludes local builds, caches and environment files, then installs offline from the frozen lockfile. Turbo builds all workspaces, checks types and lints.
2. Vitest covers tokens, production guards, API headers, deduplication, setup replay and invalid dates. A UTC calendar scan checks Indonesian and English weekdays, optional commas, Jumat and Jum’at, and both month-first and day-first dates.
3. Static checks reject exposed keys, generator references and em dashes in application copy.
4. Playwright manages both Next servers and tears them down on success or failure. The production build tests opt-in alone, DOKU navigation, quiz forwarding and Explicit Login Handoff against an intercepted API on a distinct origin. A separate preview build runs checkout through replay and checks the token preview at 390×844 and 1440×900.

ERR-001 addresses stiff presentation. Scoped GSAP motion, loaded photography, text contrast composited across translucent layers and checks for both normal and reduced motion support visual review. The screenshots still need human design judgment.

ERR-002 covers date errors and mobile obstruction. A wrong weekday fixture and a fixed dock covering a footer must trip their respective validators. Layout checks cover scroll extremes, horizontal overflow and 44 px mobile controls.

## MAR-24 Studio quiz

The root route keeps a draft in memory. Choose a sample or a JPG, PNG or WebP, replay pacing, choose an event and optionally add a line and song hint. The API receives a WebP up to 1200 px and 2 MiB via signed PUT or a sample ID, then Step 5 posts the MAR-20 snake_case payload to `POST /v1/studio/quiz-sessions/:id/generate` (`credentials: "omit"`) whenever `NEXT_PUBLIC_API_URL` is configured and displays the server `remaining_generations` count (`2 -> 1 -> 0`, handling `429` without losing the last generated preview). A successful generation opens the guarded preview immediately. The browser never enforces production IP limits.

The four local WebPs are the approved MAR-21 free Unsplash samples by [Karsten Winegeart](https://unsplash.com/photos/L29XFVmRAKc), [Jakob Owens](https://unsplash.com/photos/mLIurLmSRAY), [Jakob Owens](https://unsplash.com/photos/SiniLJkXhMc) and [Foto Pettine](https://unsplash.com/photos/IfjHaIoAoqE).

Run `npm run verify-editorial` for intercepted production API requests against a non-loopback `NEXT_PUBLIC_API_URL` (`https://api.maruplanner.test`) and browser PCA in the preview build. Without an API, local simulation requires `marketConfig.localFallback` (development or `preview` with `NEXT_PUBLIC_ALLOW_DEV_MOCK=true`, always blocked in production). Screenshots use the quiz-1, quiz-2 and quiz-5 prefixes in SCREENSHOT_DIR. Select only quiz journeys with Playwright grep "quiz".

## MAR-25 guarded preview

Studio uses the draft response `id`. Step 5 posts immediately and shows the selected photo with five swatches while the request is pending. A successful generation, including AI fallback, navigates to `NEXT_PUBLIC_EDITORIAL_URL/preview?session=<uuid>`. Studio keeps the latest successful answers, quota and photo in same-tab session storage. Storage denial can prevent resume. A 429 offers preview and checkout links only after a confirmed generation. A 404, 409 or 410 clears the session and upload key. Retry creates a new draft and extracts the sample palette or uploads the local WebP again. If the file is missing, Studio asks for a replacement and retains the other answers. Transient failures retry in place.

Editorial accepts one UUID before requesting `GET /v1/studio/quiz-sessions/:id` from NEXT_PUBLIC_API_URL without credentials or caching. It checks the unwrapped matching generated session, expiry, conversion and DesignTokensV1. Only cover, bride_groom, story and akad_resepsi render in that order. No CMS messages apply. Exact matches to all six sample colors use the existing Studio WebP. Private uploads get a text cover because the API supplies no readable photo URL. The gate links to the configured Studio origin at `/checkout?quiz_session_id=<uuid>` or `/?resume=<uuid>`.

The production Playwright suite routes HTTPS Studio and Editorial origins to isolated ports 4311 and 4312. It intercepts generation and session reads, measures computed button colors and captures loading, cover and gate at 390×844 and 1440×900. Hosted generation remains a separate integration check.
