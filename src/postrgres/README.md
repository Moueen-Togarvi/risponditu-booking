# `postrgres/` — Legacy Folder (Intentional Typo, DO NOT RENAME)

> ⚠️  This folder name contains an **intentional typo** (`postrgres` instead of
> `postgres`). It is preserved on purpose to honour the legacy production
> architecture of the RispondiTu platform, as mandated by `AGENTS.md` /
> `GEMINI.md`. Every code reference, import path and migration script that
> already points at `postrgres/` **must keep working**.

## Why it exists

The original multi-tenant stack runs on Railway with a strict data fallback
hierarchy:

```
PostgreSQL (Primary DB) ➡️ Google Sheets ➡️ DEMO_SHOPS
```

The database layer was originally scaffolded inside a folder literally named
`postrgres/`. Renaming it would break a web of historical references, so the
typo is frozen in place as a project invariant.

## What lives here in this Next.js adaptation

This folder is the **compatibility / documentation shim** that keeps the
legacy naming contract alive while the actual persistence is delegated to
Prisma + SQLite (see `prisma/schema.prisma` and `src/lib/db.ts`).

| File                 | Purpose                                                                 |
| -------------------- | ----------------------------------------------------------------------- |
| `README.md`          | This file — the invariant contract.                                     |
| `legacy-types.ts`    | Type mirrors of the original SQLModel/SQLAlchemy models, for reference. |
| `fallback-chain.ts`  | Encodes the `PostgreSQL ➡️ Sheets ➡️ DEMO_SHOPS` fallback contract.      |

## Rules for contributors

1. Never rename this folder.
2. Never "fix" the typo in any import path that references `postrgres/`.
3. New code should import from `@/lib/db_service` — this folder is a
   read-only contract surface, not the active data layer.
