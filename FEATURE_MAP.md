# Editorial feature map

| Workspace | Surface | Purpose |
| --- | --- | --- |
| apps/studio (3001) | / | Indonesian or English entry to checkout |
| | /checkout | Choose Lite, Editorial or Signature, validate contact details and preview the invitation address |
| | /checkout/simulator | Inspect a receipt and simulate payment in development or preview |
| | /checkout/success | Verify the order and open the one-time password link |
| | /auth/set-password | Confirm password, handle expired links and show Couple CMS login instructions and the invitation address |
| apps/editorial (3002) | / and /tokens-preview | Renderer home and interactive palette, typography and curated photo preview |
| | /[eventSlug], /[eventSlug]/[guestSlug], /preview/[previewToken] | Invitation, guest and preview route shells |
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

## Local verification and CI

Use Node 22, pnpm install --frozen-lockfile and pnpm exec playwright install chromium. Run npm run verify-editorial with ports 3001 and 3002 free and network access for Google Fonts and Unsplash. Set SCREENSHOT_DIR to retain full-page captures outside test-results. CI runs on pull requests and pushes to main. The first failed gate stops the run with exit 1. All four passing returns 0.

1. A temporary workspace excludes local builds, caches and environment files, then installs offline from the frozen lockfile. Turbo builds all workspaces, checks types and lints.
2. Vitest covers tokens, production guards, API headers, deduplication, setup replay and invalid dates. A UTC calendar scan checks Indonesian and English weekdays, optional commas, Jumat and Jum’at, and both month-first and day-first dates.
3. Static checks reject exposed keys, generator references and em dashes in application copy.
4. Playwright manages both Next servers and tears them down on success or failure. The production build tests opt-in alone, DOKU navigation, quiz forwarding and Explicit Login Handoff against an intercepted API on a distinct origin. A separate preview build runs checkout through replay and checks the token preview at 390×844 and 1440×900.

ERR-001 addresses stiff presentation. Scoped GSAP motion, loaded photography, text contrast composited across translucent layers and checks for both normal and reduced motion support visual review. The screenshots still need human design judgment.

ERR-002 covers date errors and mobile obstruction. A wrong weekday fixture and a fixed dock covering a footer must trip their respective validators. Layout checks cover scroll extremes, horizontal overflow and 44 px mobile controls.
