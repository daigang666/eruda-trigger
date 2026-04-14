# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

`@gangdai/eruda-trigger` — a lightweight library that lazily loads and activates [eruda](https://github.com/liriliri/eruda) in production via multiple trigger methods (URL params, sessionStorage, touch gestures, keyboard shortcuts, programmatic API). Zero runtime dependencies; `eruda` is a peer dependency.

## Commands

```bash
pnpm install               # Install dependencies
pnpm build                 # Production build (CJS + ESM + .d.ts via tsup)
pnpm dev                   # Watch mode (auto-rebuild on change)
pnpm run type-check        # TypeScript type check (tsc --noEmit)
pnpm run lint              # ESLint
```

## Architecture

The entire library lives in three source files under `src/`:

- `types.ts` — `ErudaTriggerOptions`, `ErudaDebugAPI`, `ActivationChannel` type definitions
- `eruda-trigger.ts` — Core `ErudaTrigger` class and `initErudaTrigger()` convenience function
- `index.ts` — Public barrel export

### ErudaTrigger class (eruda-trigger.ts)

Single class that owns the full lifecycle:

1. **Detection** — `init()` checks URL query params and sessionStorage for debug flags; if found, eagerly loads eruda.
2. **Lazy loading** — `enableEruda()` dynamically imports `eruda` on first activation, caches the promise to avoid duplicate loads, and persists the enabled state to sessionStorage.
3. **Trigger channels** — After init, registers touch gesture listener (bottom-left hot zone, configurable tap count/window) and keyboard shortcut (`Ctrl/Cmd+Alt+E`). Also exposes a global API object (`window.ErudaDebug` by default) for programmatic open/close.
4. **Teardown** — `destroyEruda()` calls `eruda.destroy()` and clears the sessionStorage flag.

### Key difference from vconsole-trigger

eruda uses a singleton pattern (`eruda.init()` / `eruda.destroy()`) rather than instantiation (`new VConsole()`), so the implementation tracks an `initialized` boolean instead of an instance reference.

### Build

tsup bundles `src/index.ts` into `dist/` producing CJS (`.js`), ESM (`.mjs`), declarations (`.d.ts`, `.d.mts`), and source maps. Target is ES2020. No minification; tree-shaking enabled.

## Conventions

- Comments and documentation in Chinese (中文)
- Strict TypeScript (`strict: true`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`)
- ESLint rule: `@typescript-eslint/no-explicit-any` is `warn` (avoid `any`)
- Package manager: pnpm
- Publishing: see `PUBLISH.md` for manual npm publish steps
