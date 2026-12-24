# Guardian's Embrace app

A free Bible and ministry app. People can read the King James Bible, follow a reading plan, save verses, learn about the ministry, give, and apply to volunteer. Anyone can read the Bible and see Mission and Give without an account. A free account is needed for Ask, reading plans and devotionals, the profile and volunteering (the list is in `lib/access.ts`). Volunteers and admins get extra screens.

It's a website built with Next.js, wrapped as an iPhone app with Capacitor. Accounts and shared data live in Supabase.

## Running it on your computer

You need Node 22.18 or newer.

1. Install the packages:

   ```bash
   npm install
   ```

2. Make a file called `.env.local` in the project folder. Ask a teammate for the values, or copy them from the Supabase dashboard.

   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   ```

3. Start it, then open http://localhost:3000.

   ```bash
   npm run dev
   ```

Other commands you'll use:

| Command | What it does |
|---|---|
| `npm test` | Runs the tests. They use a small built-in database, so they never touch the real one. |
| `npm run lint` | Checks the code for common mistakes |
| `npm run build` | Builds the finished app into the `out` folder |

## What's in the app

| Screen | What it's for |
|---|---|
| Today | A verse, the saved verses, and today's reading from your plan |
| Bible | The whole KJV. It works with no internet. Tap a verse to save it, share it or write a note. |
| Ask | AI answers to Bible questions. Not switched on yet, so it says "Coming soon". |
| Mission | About the ministry, and the form to apply as a volunteer |
| Give | Links to the donation page, which opens outside the app |
| Profile | Sign-in and account settings. Volunteers find Serve here, and admins also find Manage. |

The Listen button in the Bible is only a placeholder for now. The part that reads aloud is already written, in `components/ListenButton.tsx`, but isn't connected.

## Where things are in the code

| Folder | What's inside |
|---|---|
| `app/` | The screens, one folder each |
| `components/` | The pieces the screens are made of, grouped by feature |
| `lib/` | Everything that isn't visual: loading data, signing in, saving things on the phone |
| `supabase/migrations/` | Database changes, in the order they must run |
| `supabase/functions/` | Code that runs on Supabase's servers, such as sending emails |
| `scripts/` | Prepares the Bible text |
| `tests/` | The tests |
| `ios/` | The Xcode project |

When you add something, keep the same split. Screens and components show things, and anything that talks to Supabase goes in `lib/`.

## Who can do what

| Role | Can do |
|---|---|
| User | Has an account but can't sign in. This is also what a volunteer becomes when they're removed. |
| Volunteer | Signs in, and takes or cancels opportunities in Serve |
| Admin | All of that, plus posting opportunities, approving applications, and adding or removing volunteers |
| Super admin | All of that, plus choosing who is an admin |

The app hides what you can't use, but hiding isn't security. The real checks are in the database. If you add a new staff feature, add a database policy for it too, using `has_role('volunteer')` or `has_role('admin')`. There's an example in the comments of the roles migration.

### How someone becomes a volunteer

1. They fill in the form on the Mission screen.
2. The application is saved and shows up in Manage. It's also emailed to the ministry, if email is set up.
3. An admin approves it. An admin can also add someone who never applied.
4. The person gets a link to choose a password. If email isn't set up, Manage shows the link so the admin can send it.

### Opportunities

Admins post them in Serve, and volunteers sign up there. If you fill in "People needed", sign-up closes once that many have joined. An opportunity disappears from the list a day after it ends.

## Setting up Supabase

You only do this once per project. You need the [Supabase CLI](https://supabase.com/docs/guides/cli).

1. Update the database and upload the volunteer functions:

   ```bash
   supabase link --project-ref <project-ref>
   supabase db push
   supabase functions deploy volunteer-apply volunteer-invite
   ```

   If you paste the migrations into the SQL editor instead, run them one at a time, in order. Then run `supabase migration repair --status applied <number>` for each one, where the number is the start of the file name. Otherwise `db push` will try to run them again later.

2. Make the first super admin. Add the person with a password under Authentication, Users. Then run this in the SQL editor with their email:

   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'super_admin' from auth.users where email = 'person@example.com'
   on conflict (user_id) do update set role = excluded.role;
   ```

   After that, use Manage. It's worth having two super admins, in case one loses access.

3. Under Authentication, keep "Allow new users to sign up" and "Confirm email" on. Anyone can make a free account from the Sign up page, and the confirmation email stops fake addresses.

4. Add the secrets below under Edge Functions, Secrets. Also add `<APP_URL>/reset-password` to the allowed redirect URLs.

| Secret | What it is |
|---|---|
| `APP_URL` | The web address of the app, with no slash at the end. Invite links open there. |
| `VOLUNTEER_NOTIFY_EMAIL` | Who gets an email when someone applies |
| `RESEND_API_KEY` | The key from [Resend](https://resend.com), which sends our emails |
| `EMAIL_FROM` | The sender, such as `Guardian's Embrace <volunteers@example.org>`. The domain has to be verified in Resend. |

A few things were made by hand in the Supabase dashboard and aren't in this repo: the `profiles` and `notes` tables. A brand-new Supabase project needs those too.

Ask has its own setup. See [docs/ask.md](docs/ask.md).

Before release, go through [docs/release.md](docs/release.md). The daily devotionals are explained in [docs/devotionals.md](docs/devotionals.md).

## Building the iPhone app

This part needs a Mac with Xcode, and an Apple Developer account to put it on the App Store. Copy `.env.local` to the Mac first, because it isn't in GitHub.

```bash
npm install
npm run build
npx cap sync ios
npx cap open ios
```

Then press Run in Xcode. Do the build and sync again after every code change, or the phone will keep showing the old version.

## Good to know

- **Saved verses and plans stay on the phone.** So do notes, unless you're signed in. They don't move to a new phone, and deleting the app deletes them.
- **Never commit secrets.** The two values in `.env.local` are safe to ship in the app. Every other key belongs in Supabase, and nothing secret should have a name starting with `NEXT_PUBLIC_`, because those end up inside the app.
- **Only add Bible texts we're allowed to use.** The KJV is fine. NIV, ESV and most modern ones need written permission.
- **This is Next.js 16,** which changed a lot from older versions. Check the docs in `node_modules/next/dist/docs/` before using something you remember from before.

## When something isn't working

| What you see | What's usually wrong |
|---|---|
| "relation ... does not exist" | A migration hasn't been run. Run the missing ones in order. |
| No confirmation email arrives | Supabase's own email only sends a few an hour. Set up Resend as the email sender, see [docs/release.md](docs/release.md). |
| A volunteer can't see Serve | Their account has the plain user role. Make them a volunteer in Manage. |
| Serve shows an error | The opportunities migration hasn't been run |
| An application or invite won't send | The two volunteer functions haven't been deployed |
| No emails arrive | One of the email secrets is missing, or the domain isn't verified in Resend |
| The iPhone app shows old screens | Run `npm run build` and `npx cap sync ios` again |
