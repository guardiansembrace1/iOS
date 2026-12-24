"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { afterSignIn } from "@/lib/access";
import { Mail } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import TextField from "@/components/auth/TextField";
import FormBanner from "@/components/auth/FormBanner";
import PasswordStrength from "@/components/auth/PasswordStrength";
import { signUp, friendlyAuthError } from "@/lib/auth";

const MIN_PASSWORD_LENGTH = 8;

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
}

export default function SignUpPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkInbox, setCheckInbox] = useState(false);

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (!name.trim()) errors.name = "Please enter your name.";
    if (!email.trim()) {
      errors.email = "Please enter your email.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "That does not look like an email address.";
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (confirm !== password) errors.confirm = "The two passwords do not match.";
    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    // Read where to go now: once signed in, the app may move off this page
    // (and its address) before this function finishes.
    const destination = afterSignIn(new URLSearchParams(window.location.search).get("next"));
    setLoading(true);
    const { data, error } = await signUp(name.trim(), email.trim(), password);
    setLoading(false);

    if (error) {
      setFormError(friendlyAuthError(error.message));
      return;
    }

    // No session means Supabase sent a confirmation email first.
    if (!data.session) {
      setCheckInbox(true);
      return;
    }

    router.replace(destination);
    router.refresh();
  }

  if (checkInbox) {
    return (
      <AuthShell
        title="Check your email"
        subtitle={`We sent a link to ${email.trim()}. Open it to finish making your account.`}
      >
        <div className="flex flex-col items-start gap-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--color-card-muted)]">
            <Mail size={20} color="var(--color-gold)" aria-hidden />
          </div>
          <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]" aria-live="polite">
            No email after a few minutes? Check your spam folder, or go back and
            make sure the address is right.
          </p>
          <Link
            href="/sign-in"
            className="w-full rounded-xl bg-[var(--color-gold)] p-3.5 text-center text-sm font-semibold text-white shadow-sm"
          >
            Go to sign in
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Free. It keeps your Ask questions and reading plans."
      footer={
        <div className="space-y-4">
          <p className="text-center text-sm text-[var(--color-ink-muted)]">
            Already have an account?{" "}
            <Link href="/sign-in" className="font-semibold text-[var(--color-gold-dark)]">
              Sign in
            </Link>
          </p>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {formError && <FormBanner tone="error">{formError}</FormBanner>}

        <TextField
          label="Your name"
          value={name}
          onChange={setName}
          autoComplete="name"
          error={fieldErrors.name}
          disabled={loading}
        />
        <TextField
          label="Email"
          type="email"
          inputMode="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
          autoComplete="email"
          error={fieldErrors.email}
          disabled={loading}
        />
        <div>
          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
            autoComplete="new-password"
            error={fieldErrors.password}
            disabled={loading}
          />
          <PasswordStrength password={password} />
        </div>
        <TextField
          label="Confirm password"
          type="password"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
          error={fieldErrors.confirm}
          disabled={loading}
        />

        <p className="text-xs leading-relaxed text-[var(--color-ink-muted)]">
          By creating an account you agree to our{" "}
          <Link href="/privacy" className="font-semibold text-[var(--color-gold-dark)]">
            privacy policy
          </Link>
          .
        </p>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[var(--color-gold)] p-3.5 text-sm font-semibold text-white shadow-sm transition-opacity disabled:opacity-60"
        >
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthShell>
  );
}
