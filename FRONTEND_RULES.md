# ConvertIt — Frontend Engineering Rules & Guidelines

All frontend code in `convertIt/` (`app/`, `components/`, `lib/`) must strictly follow these rules.

---

## 1. Test & Validation Execution Policy
- **Never run tests or validation checks automatically** (`vitest`, `tsc --noEmit`, `eslint`, `next build`, `playwright`). Always provide the exact commands to the developer to run manually.
- **API-Focused Testing:** Write unit/integration test cases **only** for API calls, backend-connected hooks, schema validations, and critical request/response flows that could break in production. Do **not** write redundant tests for simple UI buttons or static overview cards.

---

## 2. State Management & API Stack
- **Global State:** Use **Zustand** (`app/store/*`) for shared studio/application state.
- **API & Form Stack:** Combine **Zod** (`app/lib/schemas/*`) + **`useForm()`** (`react-hook-form` + `@hookform/resolvers/zod`) + **TanStack Query** (`@tanstack/react-query` in `app/hooks/*`) for all form submissions and backend API calls.

---

## 3. File Size, Component Split & Memoization
- **Max File Length:** Every `.ts` / `.tsx` file must stay **at or under 600 lines**.
- **Sub-Component Separation:** Split complex workspaces into independent, single-responsibility sub-components.
- **Memoization:** Use `useCallback` to memoize event handlers/callbacks passed to children or effects, and `useMemo` to memoize derived lists, filtered formats, and expensive computations.

---

## 4. Centralized Loaders & Animations
- **Loaders:** All loading states and `<Suspense>` fallbacks must use the centralized components in `lib/components/ui/loaders` (`@/lib/components/ui/loaders`). Avoid scattering ad-hoc inline spinners in new or refactored components.
- **Animations:** Keep animations minimal and CSS-driven unless explicitly requested. If GSAP animations are requested, place them in `lib/animations/`.

---

## 5. Request Cancellation & Debouncing
- **AbortController:** All fetch/API conversion hooks must cancel in-flight requests on unmount or superseded requests using `AbortController` (see `app/hooks/useConversionRequest.ts`).
- **Debouncing:** Use `useDebounce` (`app/hooks/useDebounce.ts`) for rapid user inputs (search, live Markdown/Diff previews, dimension inputs, alias checks).

---

## 6. Light/Dark Theme & Contrast Tokens
- Always use semantic theme tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-secondary`, `bg-muted`).
- **Prohibited:** Hardcoded dark-only classes (`text-white` on card surfaces, `text-slate-300`, `text-slate-400`, `bg-white/*`, `border-white/*`, `bg-black/*`). Reserve `text-white` strictly for solid colored CTA buttons (`bg-red-600`, `bg-indigo-600`, `bg-green-600`).
