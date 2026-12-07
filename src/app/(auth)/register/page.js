"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";
import { AuthCard, FormError, GoogleButton, useRedirectIfAuthed } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/Button";

const field = "studio-input";
const label = "studio-label text-[var(--studio-muted)]";

export default function RegisterPage() {
  const router = useRouter();
  useRedirectIfAuthed();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "buyer" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);


  const submit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    const { error: signUpError } = await authClient.signUp.email({
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      role: form.role,
    });
    setLoading(false);

    if (signUpError) {
      setError(signUpError.message || "Could not create your account.");
      return;
    }
    router.replace("/");
    router.refresh();
  };

  return (
    <div className="studio-wrap py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <AuthCard
          title="Create your account."
          subtitle="Buy second-hand, or start selling in minutes."
          footer={
            <>
              Already have an account?{" "}
              <Link href="/login" className="studio-link">
                Sign in
              </Link>
            </>
          }
        >
          <form onSubmit={submit} className="space-y-4">
            <FormError message={error} />

            <fieldset className="space-y-1.5">
              <legend className={label}>I want to</legend>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: "buyer", label: "Buy items" },
                  { value: "seller", label: "Sell items" },
                ].map((option) => {
                  const active = form.role === option.value;
                  return (
                    <label
                      key={option.value}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center justify-center rounded-full border px-3 text-sm font-bold transition-colors",
                        active
                          ? "border-transparent bg-brand-200 text-ink-900"
                          : "border-ink-300 text-ink-600 hover:border-ink-900 hover:bg-ink-50 dark:border-ink-500 dark:text-ink-200 dark:hover:bg-ink-800"
                      )}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={option.value}
                        checked={active}
                        onChange={() => setForm({ ...form, role: option.value })}
                        className="sr-only"
                      />
                      {option.label}
                    </label>
                  );
                })}
              </div>
              <p className="text-xs text-ink-500">You can switch between buying and selling later.</p>
            </fieldset>

            <div className="space-y-1.5">
              <label htmlFor="name" className={label}>Full name</label>
              <input
                id="name"
                required
                autoComplete="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={field}
              />
            </div>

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
                minLength={8}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className={field}
              />
              <p className="text-xs text-ink-500">At least 8 characters.</p>
            </div>

            <Button type="submit" className="w-full" loading={loading}>
              Create account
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
