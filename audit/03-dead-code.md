# 03 - Dead Code & Code Quality Audit: Luxor Rides / Submarina Trips

**Target System:** Luxor Rides (`submarinatrips.com`)  
**Auditor:** Principal Code-Quality Auditor  
**Date:** November 2026  
**Scope:** Dead Files, Orphaned Components, Unused Dependencies, Deprecated RPCs/Migrations, Over-Engineering, TypeScript Quality

---

## 1. Dead Code Inventory

The following table catalogs files, components, functions, migrations, and dependencies that are entirely unused or dead in production.

| Item / Symbol | File Location | Type | Verification Proof (Grep / Tool Output) | Safe to Delete? |
| :--- | :--- | :--- | :--- | :--- |
| `FleetAndExperience.tsx` | `src/components/FleetAndExperience.tsx` | Component | Zero imports across entire codebase. Replaced by `FleetSection.tsx` and `TouristsSection.tsx` in `Home.tsx`. | **Yes (Safe)** |
| `CurrencySwitcher.tsx` | `src/components/CurrencySwitcher.tsx` | Component | Returns `null` (4 lines). Only imported in `TripStatus.tsx` and `CurrencySwitcher.test.tsx`. Remnant of removed multi-currency feature. | **Yes (Safe after removing import)** |
| `rates` Edge Function | `supabase/functions/rates/index.ts` | Edge Function | 137 lines. Never invoked in frontend or database (`supabase.functions.invoke('rates')` returns 0 hits). | **Yes (Safe)** |
| `002_fx_rates.sql` | `supabase/migrations/002_fx_rates.sql` | Migration / Schema | Creates `fx_rates` table. Deprecated when pricing standardized exclusively to USD ($). | **Yes (Table can be dropped)** |
| `005_booking_notifications.sql` | `supabase/migrations/005_booking_notifications.sql` | Migration File | Empty 1-line file containing only a comment. | **Yes (Safe)** |
| `motion` package | `package.json:15` | Dependency | Configured in `vite.config.ts:52` manual chunk, but never imported in any `.tsx` or `.ts` file. | **Yes (Safe to npm uninstall)** |
| `window.emailjs` Fallback | `src/lib/email.ts:20-24, 125-137` | Mock / Dead Code | Fallback checks `window.emailjs`. EmailJS SDK is never imported or loaded in `index.html`. Dead branch. | **Yes (Safe)** |
| `rates` & `ratesUnavailable` in Context | `src/context/CurrencyContext.tsx:21, 48` | Context State | Hardcodes `rates: DEFAULT_FALLBACK_RATES` and `ratesUnavailable: false`. No dynamic rate fetching exists. | **Yes (Safe to simplify)** |
| `convert` utility | `src/lib/currency.ts:26-28` | Function | `convert(amount) { return amount }`. Identity function doing nothing. | **Yes (Safe)** |

---

## 2. Dependency Audit (`depcheck` & `npm audit`)

### `npm audit` Output:
```text
found 0 vulnerabilities
```

### `npx depcheck` Output:
```text
Unused dependencies:
* motion
Unused devDependencies:
* @testing-library/user-event
* autoprefixer
* postcss
* tailwindcss
```
*Note on devDependencies:* `tailwindcss`, `postcss`, and `autoprefixer` are used by the build toolchain via `postcss.config.js` and `tailwind.config.js`. However, `motion` is definitively unused in application source files and adds unnecessary weight to `package.json`.

---

## 3. TypeScript Quality & Technical Debt Analysis

### A. Non-Strict `any` Casts
A search across `src/` reveals **42 occurrences** of the `any` keyword, bypassing TypeScript's type checker in critical business paths:
- `src/pages/driver/Dashboard.tsx:184`:
  ```ts
  if ((b as any).price_usd != null && Number((b as any).price_usd) > 0) return Number((b as any).price_usd)
  ```
- `src/components/TripsSection.tsx:54`:
  ```ts
  category: (override.category as any) || st.category,
  ...
  translations: (override as any).translations,
  ```
- `src/pages/UserDashboard.tsx:32`:
  ```ts
  const [user, setUser] = useState<any>(null)
  ```
- `supabase/functions/booking-notify/index.ts:1`:
  ```ts
  // @ts-nocheck
  ```
  The entire backend edge function suppresses all type checks with `// @ts-nocheck`.

### B. Missing Linting Setup
Running `npx eslint .` fails with:
```text
ESLint couldn't find an eslint.config.* file.
```
The repository lacks an active ESLint configuration. Code-style, unused variables, and subtle React hook closure bugs (such as missing `useEffect` dependency array items) are not caught during development.

---

## 4. Code Duplication & God-Component Smell

1. **Massive Monolithic Component: `Dashboard.tsx` (3,368 lines)**
   - The admin dashboard contains over 15 separate modals and views implemented in a single component.
   - Any state change in the review modal or sound alert re-renders large sections of the dispatch table.
2. **Duplicated Route Fallback Data:**
   - Default trip highlights and route structures are copy-pasted across `STATIC_TRIPS` (`trips.ts`), `TripsSection.tsx`, `TripDetailPage.tsx`, and `BookingPage.tsx`.
   - If the business changes a route highlight (e.g. from "Chilled Water" to "Free Cold Soda"), the change must be edited in four separate files or it falls out of sync.
3. **Double Translations Storage:**
   - General UI labels are stored in `src/context/I18nContext.tsx` (1,515 lines).
   - Trip-specific titles, highlights, and descriptions are stored in `src/data/tripTranslations.ts` (1,583 lines).
   - Dynamic database trips have translations stored as a JSONB column `translations` in `destinations`.
   - This creates a 3-tier translation hierarchy that is complex and difficult to maintain.
