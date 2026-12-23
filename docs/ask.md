# Ask (AI Bible questions)

Ask answers questions only from the text pools a reader has selected, and cites the passages it used. If the pools do not answer the question, it says so. There is one pool so far, the King James Version.

| Part | Where |
|---|---|
| Ask page | `app/ask/`, `components/ask/`, `lib/ask.ts` |
| Edge Function | `supabase/functions/ask/` |
| Embeddings for ingestion | `supabase/functions/embed/` (service role only) |
| Tables and search | `supabase/migrations/` |
| Loading the KJV | `scripts/ingest-kjv.mjs`, `scripts/ingest/` |

Inside `ask`, `domain/` holds the rules, `application/` the use case and the ports it needs, `infrastructure/` the Supabase, Claude and OpenAI adapters, and `http/` the request handling. `index.ts` connects them. Dependencies point inwards: `domain/` and `application/` import nothing from the other two.

## Settings

| Name | Where it goes | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `.env.local` | Already used by the app. Safe to ship. |
| `NEXT_PUBLIC_ASK_ENABLED` | `.env.local` (optional) | Ask is on by default. Set it to `false` to pause Ask: it then shows "Coming soon" and sends nothing. |
| `ANTHROPIC_API_KEY` | Supabase Edge Function secret | Ask uses Claude Haiku (`claude-haiku-5-5`, low effort, the cheapest setting) when this is set. Never put it in `.env.local` or any `NEXT_PUBLIC_` name. |
| `OPEN_AI_API_KEY` | Supabase Edge Function secret | Used only when there is no Claude key. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | `.env.ingest`, on the machine that runs ingestion | Full database access. Git ignores the file. Supabase gives its functions these values itself. |

## Setting it up

```bash
supabase link --project-ref <project-ref>
supabase db push                      # tables, search, rate limits
supabase functions deploy ask embed
```

Add `ANTHROPIC_API_KEY` (or `OPEN_AI_API_KEY`) in the Supabase dashboard under Edge Functions, Secrets. Then load the KJV, which needs Node 22.18 or later:

```bash
npm run build:bible
npm run ingest:kjv                    # reads .env.ingest
```

Ingestion is safe to repeat. It skips passages that have not changed, and the pool stays hidden until the first full run finishes.

## Adding a pool

Write an ingestion script like `scripts/ingest-kjv.mjs` with its own chunking, and reuse `scripts/ingest/ask-store.mjs`. Give every chunk a `metadata.chapter_ref` (such as `John 3`) if the text has chapters. The schema and the function need no changes. Only add texts that are in the public domain or that the ministry has written permission to use.

## Limits

Ask needs a signed-in account. Each person gets 15 questions a day, and at most 3 about one verse or passage (the `passage_ref` the app sends). The day starts at midnight New York time; change `TIME_ZONE` in `infrastructure/supabase-rate-limiter.ts` to move it. The numbers are in `domain/limits.ts`. Questions are limited to 500 characters, and the database does not store them. Set a monthly spend limit with the AI company as well.

## Tests

```bash
npm test
```

This covers refusals, the crisis path, rate limiting and the migration, which runs on an in-process Postgres. It needs Node 22.18 or later.
