"use client";

import { useState } from "react";
import { AtSign, Check, Copy, Globe, Mail, MessageCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";

const EMAILS = ["mahathirmohammod88@gmail.com", "sofikulhossain121@gmail.com"];
const WHATSAPP_DISPLAY = "01997818054";
// wa.me needs the country code and no leading zero.
const WHATSAPP_URL = "https://wa.me/8801997818054";
const FACEBOOK_URL = "https://www.facebook.com/m.mahathir.381712";

const field =
  "w-full rounded-xl border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-ink-700 dark:bg-ink-800";

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Copy ${value}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // clipboard blocked: the address is still visible and clickable
        }
      }}
      className="grid size-7 shrink-0 place-items-center rounded-lg text-ink-400 hover:bg-ink-100 hover:text-ink-700 dark:hover:bg-ink-800 dark:hover:text-ink-200"
    >
      {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      <span className="sr-only" role="status">
        {copied ? "Copied" : ""}
      </span>
    </button>
  );
}

// The form has no backend: it opens the visitor's mail app with everything filled in.
function MessageForm() {
  const [to, setTo] = useState(EMAILS[0]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const submit = (event) => {
    event.preventDefault();
    if (name.trim().length < 2) return setError("Please add your name");
    if (message.trim().length < 10) return setError("Please write at least a sentence");
    setError("");
    const subject = `ReSell Hub enquiry from ${name.trim()}`;
    const body = `${message.trim()}\n\n— ${name.trim()}`;
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <form
      onSubmit={submit}
      className="mt-4 space-y-3 rounded-2xl border border-ink-200 p-5 dark:border-ink-800"
    >
      <h2 className="font-semibold">Send us a message</h2>

      <label className="block text-sm">
        <span className="mb-1 block font-medium">Send to</span>
        <select value={to} onChange={(e) => setTo(e.target.value)} className={field}>
          {EMAILS.map((email) => (
            <option key={email} value={email}>
              {email}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm">
        <span className="mb-1 block font-medium">Your name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          autoComplete="name"
          className={field}
        />
      </label>

      <label className="block text-sm">
        <span className="mb-1 block font-medium">Message</span>
        <textarea
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={1500}
          placeholder="Order id, listing link, or whatever else helps."
          className={field}
        />
      </label>

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}

      <Button type="submit" className="w-full sm:w-auto">
        <Send className="size-4" aria-hidden /> Open in your mail app
      </Button>
      <p className="text-xs text-ink-400">
        This opens your own email app with the message ready to send — nothing is stored on this site.
      </p>
    </form>
  );
}

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Contact</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight">Get in touch</h1>
      <p className="mt-3 text-sm text-ink-600 dark:text-ink-300">
        Questions about an order, a listing or your account? Reach the team directly.
      </p>

      <ul className="mt-8 space-y-3">
        <li className="rounded-2xl border border-ink-200 p-4 dark:border-ink-800">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
              <Mail className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="font-medium">Email</p>
              <ul className="mt-1 space-y-0.5">
                {EMAILS.map((email) => (
                  <li key={email} className="flex items-center gap-1">
                    <a
                      href={`mailto:${email}`}
                      className="break-all text-sm text-ink-700 hover:text-brand-700 hover:underline dark:text-ink-200"
                    >
                      {email}
                    </a>
                    <CopyButton value={email} />
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-ink-500">
                Best for account issues, payment questions and data requests.
              </p>
            </div>
          </div>
        </li>

        <li className="flex items-start gap-3 rounded-2xl border border-ink-200 p-4 dark:border-ink-800">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
            <MessageCircle className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="font-medium">WhatsApp</p>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-ink-700 hover:text-brand-700 hover:underline dark:text-ink-200"
            >
              {WHATSAPP_DISPLAY}
            </a>
            <p className="mt-1 text-xs text-ink-500">Fastest for quick questions about a listing.</p>
          </div>
        </li>

        <li className="flex items-start gap-3 rounded-2xl border border-ink-200 p-4 dark:border-ink-800">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
            <Globe className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="font-medium">Facebook</p>
            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noreferrer"
              className="text-sm text-ink-700 hover:text-brand-700 hover:underline dark:text-ink-200"
            >
              m.mahathir.381712
            </a>
            <p className="mt-1 text-xs text-ink-500">Message us on Facebook if that is easier.</p>
          </div>
        </li>

        <li className="flex items-start gap-3 rounded-2xl border border-ink-200 p-4 dark:border-ink-800">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
            <MessageCircle className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="font-medium">Report a listing</p>
            <p className="text-sm text-ink-700 dark:text-ink-200">Use the report button</p>
            <p className="mt-0.5 text-xs text-ink-500">
              Every product page has one. Reports go straight to the admin queue.
            </p>
          </div>
        </li>
      </ul>

      <MessageForm />

      <p className="mt-6 text-xs text-ink-400">
        Order-specific problems are fastest to solve with the order id from your buyer dashboard.
      </p>
    </div>
  );
}