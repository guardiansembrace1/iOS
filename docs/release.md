# Release checklist

Things to do before the app goes to the App Store. The code side is done. These are the settings and approvals only a person can do.

## Supabase

- Add `ANTHROPIC_API_KEY` under Edge Functions, Secrets. Ask then uses Claude. Never put the key in `.env.local` or in a `NEXT_PUBLIC_` name.
- Keep "Allow new users to sign up" on, and keep "Confirm email" on, under Authentication, Sign In / Providers. Anyone can make an account, and they must click the link in their email first.
- Turn on leaked password protection under Authentication, Passwords.
- Keep one or two super admins, not more. Change the others to admin in Profile, Manage.
- For volunteer emails, add `RESEND_API_KEY`, `EMAIL_FROM` and `VOLUNTEER_NOTIFY_EMAIL` as secrets.

## Emails through Resend

Supabase's own email sender only sends a few emails an hour, which isn't enough once anyone can sign up. Resend sends them instead.

1. Make a free account at resend.com. Add the ministry's domain (guardiansembrace.org) under Domains and add the DNS records it shows you. Wait until it says Verified.
2. Make an API key under API Keys.
3. In Supabase, go to Authentication, Emails, SMTP Settings and turn on custom SMTP:
   - Sender email: something like `no-reply@guardiansembrace.org`
   - Sender name: `Guardian's Embrace`
   - Host: `smtp.resend.com`
   - Port: `465`
   - Username: `resend`
   - Password: the Resend API key
4. Use the same key as the `RESEND_API_KEY` secret above, so volunteer emails go through Resend too.
5. Under Authentication, Rate Limits, raise "emails per hour" to what you need, for example 100.
6. Sign up with a test email and check the confirmation email arrives.

The sign-up, confirmation, password reset and volunteer invite emails all go through Resend after this.
- When the web app has a real address, add `APP_URL`, and add `<APP_URL>/reset-password` to the allowed redirect URLs under Authentication, URL Configuration.

## Spending

- Set a monthly limit in the Claude Console. Ask uses Claude Haiku 5.5, which costs $0.10 per million tokens in and $0.50 out. A question costs about a tenth of a cent.

## Words that need approval

- The privacy page (`app/privacy/page.tsx`) is a draft. Have the ministry read it, then put it on the website too. Apple asks for a privacy link.
- The "What we believe" text (`app/mission/beliefs/page.tsx`) must be swapped for the ministry's approved wording.

## Building the app

- On a Mac, put `.env.local` in the project folder (the two `NEXT_PUBLIC_SUPABASE_` lines), then run `npm install` and `npm run ios`. It checks the settings, builds, copies the build into the iOS app and opens Xcode. `npm run ios:run` launches it straight on a simulator instead.
- Run it again after every pull. The iOS app only has the code from the last time it ran.
- TestFlight first, then App Store review.

## Before you press release

- Ask a few real questions on a phone.
- Invite a test volunteer, let them sign in, sign up for a shift, and delete their account.
