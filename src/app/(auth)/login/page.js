"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { AuthCard, FormError, GoogleButton, Spinner, useRedirectIfAuthed } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/Button";

const field = "studio-input";
const label = "studio-label text-[var(--studio-muted)]";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/";
  useRedirectIfAuthed();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);


  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error: signInError } = await authClient.signIn.email({
      email: form.email.trim(),
      password: form.password,
    });
    setLoading(false);

    if (signInError) {
      setError(signInError.message || "Could not sign in. Check your email and password.");
      return;
    }
    router.replace(redirectTo);
    router.refresh();
  };

  return (
    <div className="studio-wrap py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <AuthCard
          title="Welcome back."
          subtitle="Sign in to buy, sell and track your orders."
          footer={
            <>
              New here?{" "}
              <Link href="/register" className="studio-link">
                Create an account
              </Link>
            </>
          }
        >
          <form onSubmit={submit} className="space-y-4">
            <FormError message={error} />

            <div className="space-y-1.5">
              <label htmlFor="email" className={label}>Email</label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={field}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className={label}>Password</label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className={field}
              />
            </div>

            <Button type="submit" className="w-full" loading={loading}>
              Sign in
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-ink-400">
            <span className="h-px flex-1 bg-ink-200 dark:bg-ink-700" /> or <span className="h-px flex-1 bg-ink-200 dark:bg-ink-700" />
          </div>

          <GoogleButton />
        </AuthCard>
      </div>
    </div>
  );
}
export default function LoginPage() {
  // useSearchParams needs a Suspense boundary during prerender
  return (
    <Suspense
      fallback={
        <div className="grid min-h-[60vh] place-items-center">
          <Spinner />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
