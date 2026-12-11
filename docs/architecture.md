# Customer web structure

`app/` owns Next routes, layouts and global styles. `app/page.tsx` delegates to `features/customer-order/CustomerOrderPage.tsx`.
`features/customer-order/components/` owns feature UI; `types.ts` owns DTOs; `orderRules.ts` owns pure rules.
`api.ts` owns fetch transport, `config/api.ts` the base URL, and `i18n.ts`/`copy.ts` localization.
Shared theme components/providers live in `components/theme/`. Features must not import `app/`.
Payment polling retains x-payment-token and no-store behavior.

Run `npm test`, `npm run lint`, and `npm run build` when dependencies are available.
Full rationale, actual checks and limitations: `../restaurant-system-backend/docs/workspace-architecture.md` (relative to this repository root).
