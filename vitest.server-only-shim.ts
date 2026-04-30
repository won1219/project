// Vitest shim for `server-only` — the real module throws when imported in a
// client bundle. In tests we run server modules in jsdom, so the guard is
// disabled and replaced with this no-op.
export {};
