This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Ask (AI Bible questions)

Ask answers questions only from the text pools a reader has selected, and cites the passages it used. If the pools do not answer the question, it says so. There is one pool so far, the King James Version.

| Part | Where |
|---|---|
| Ask page | `app/ask/`, `components/ask/`, `lib/ask.ts` |
| Edge Function | `supabase/functions/ask/` |
| Embeddings for ingestion | `supabase/functions/embed/` (service role only) |
| Tables and search | `supabase/migrations/` |
| Loading the KJV | `scripts/ingest-kjv.mjs`, `scripts/ingest/` |

Inside `ask`, `domain/` holds the rules, `application/` the use case and the ports it needs, `infrastructure/` the Supabase and Claude adapters, and `http/` the request handling. `index.ts` connects them. Dependencies point inwards: `domain/` and `application/` import nothing from the other two.

### Settings

| Name | Where it goes | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `.env.local` | Already used by the app. Safe to ship. |
| `NEXT_PUBLIC_ASK_ENABLED` | `.env.local` | Set to `true` once the function is deployed and works. Until then Ask shows "Coming soon" and sends nothing. |
| `ANTHROPIC_API_KEY` | Supabase Edge Function secret | Never put it in `.env.local` or any `NEXT_PUBLIC_` name. |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | `.env.ingest`, on the machine that runs ingestion | Full database access. Git ignores the file. Supabase gives its functions these values itself. |

### Setting it up

```bash
supabase link --project-ref <project-ref>
supabase db push                      # tables, search, rate limits
supabase functions deploy ask embed
```

Add `ANTHROPIC_API_KEY` in the Supabase dashboard under Edge Functions, Secrets. Then load the KJV, which needs Node 22.18 or later:

```bash
npm run build:bible
npm run ingest:kjv                    # reads .env.ingest
```

Ingestion is safe to repeat. It skips passages that have not changed, and the pool stays hidden until the first full run finishes.

### Adding a pool

Write an ingestion script like `scripts/ingest-kjv.mjs` with its own chunking, and reuse `scripts/ingest/ask-store.mjs`. Give every chunk a `metadata.chapter_ref` (such as `John 3`) if the text has chapters. The schema and the function need no changes. Only add texts that are in the public domain or that the ministry has written permission to use.

### Limits

Questions are limited to 500 characters, 30 an hour for a signed-in user and 60 an hour for each IP address when signed out. IP addresses are stored only as keyed hashes, and the database does not store questions. Set a monthly spend limit in the Claude Console as well.

### Tests

```bash
npm test
```

This covers refusals, the crisis path, rate limiting and the migration, which runs on an in-process Postgres. It needs Node 22.18 or later.

## Roles

Readers need no account. Only volunteers and staff sign in.

| Role | Can do |
|---|---|
| User | Has an account but may not sign in. New accounts start here, and so does a volunteer who is removed. |
| Volunteer | Signs in and takes opportunities in Serve |
| Admin | Also posts opportunities in Serve and sees who signed up. Uses Manage to review applications, and to add and remove volunteers. |
| Super admin | Also makes and removes admins and super admins |

Each role includes the ones above it in the table. Serve and Manage are in the Account section of Profile. Roles live in `user_roles`, which only the database function `set_user_role` can change.

The app only hides what a role cannot use, so every new staff feature also needs a database policy. Use `has_role('volunteer')` or `has_role('admin')`, as the comment in the roles migration shows.

### The first super admin

1. Run `supabase db push`.
2. In the Supabase dashboard, open Authentication, Users and add the person with a password.
3. Run this once in the SQL editor:

```sql
insert into public.user_roles (user_id, role)
select id, 'super_admin' from auth.users where email = 'person@example.com'
on conflict (user_id) do update set role = excluded.role;
```

After that, use Manage. Have at least two super admins, in case one loses access.

## Volunteers

Anyone can apply from the Mission page. The application is saved, emailed to the ministry and listed in Manage. When an admin approves it, or adds someone directly, that person gets a link to choose a password. If email is not set up, Manage shows the link so the admin can send it.

```bash
supabase functions deploy volunteer-apply volunteer-invite
```

Set these as Edge Function secrets:

| Name | Notes |
|---|---|
| `VOLUNTEER_NOTIFY_EMAIL` | Who is told about new applications |
| `RESEND_API_KEY` | From [Resend](https://resend.com), which sends the emails |
| `EMAIL_FROM` | Such as `Guardian's Embrace <volunteers@example.org>`, on a domain verified in Resend |
| `APP_URL` | Web address of the app, without a slash at the end. Invite links open `/reset-password` there. |

In the Supabase dashboard, under Authentication:

- Turn off "Allow new users to sign up". The app has no sign-up page, but this is what stops people creating accounts through the API.
- Add `<APP_URL>/reset-password` to the allowed redirect URLs.

### Opportunities

Admins post in Serve, under Profile, where they can also edit and delete. Volunteers see what is coming up, sign up and can cancel. "People needed" limits the places, and the database stops anyone taking more than that. An opportunity leaves the list a day after it ends.

The opportunities migration replaces every older policy on `volunteer_opportunities` and `shift_signups`.

## What stays on the device

Saved verses, plan progress, text size and the last chapter read are kept in the browser storage of the app (`lib/device-store.ts`). So are a reader's chapter notes; a signed-in volunteer's notes are in their account. What is on the device does not move to another phone, and deleting the app deletes it.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
