"use client";

import { useState } from "react";
import { Check, Copy, Mail, MessageCircle, Send, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";

const EMAIL = "mahathirmohammod88@gmail.com";
const WHATSAPP_DISPLAY = "01997818054";
// wa.me needs the country code and no leading zero.
const WHATSAPP_URL = "https://wa.me/8801997818054";

const field = "studio-input";
const label = "studio-label text-[var(--studio-muted)]";
const iconTile =
  "grid size-10 shrink-0 place-items-center rounded-full bg-brand-200 text-ink-900";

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
      className="grid size-7 shrink-0 place-items-center rounded-full text-ink-400 hover:bg-brand-200 hover:text-ink-900"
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
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <form onSubmit={submit} className="studio-card mt-4 space-y-3 p-5">
      <h2 className="studio-h2">Send us a message.</h2>
      <p className="text-xs text-ink-500">Goes to {EMAIL}.</p>

      <label className="block">
        <span className={label}>Your name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          autoComplete="name"
          className={`${field} mt-1.5`}
        />
      </label>

      <label className="block">
        <span className={label}>Message</span>
        <textarea
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={1500}
          placeholder="Order id, listing link, or whatever else helps."
          className={`${field} mt-1.5`}
        />
      </label>

      {error && (
        <p role="alert" className="text-xs font-semibold text-red-700">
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
    <div className="studio-wrap py-12 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="studio-label flex items-center gap-2 text-[var(--studio-muted)]">
          <span className="size-2 rounded-full bg-[var(--studio-acid)] ring-1 ring-[#70813b]" aria-hidden />
          Contact
        </p>
        <h1 className="studio-h1 mt-3">Get in touch.</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
          Questions about an order, a listing or your account? Reach the team directly.
        </p>

        <ul className="mt-8 space-y-3">
          <li className="studio-card flex items-start gap-3 p-4">
            <span className={iconTile}>
              <Mail className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="studio-label text-[var(--studio-muted)]">Email</p>
              <div className="mt-1 flex items-center gap-1">
                <a href={`mailto:${EMAIL}`} className="break-all text-sm font-semibold text-ink-800 hover:underline hover:underline-offset-4 dark:text-ink-100">
                  {EMAIL}
                </a>
                <CopyButton value={EMAIL} />
              </div>
              <p className="mt-1 text-xs text-ink-500">
                Best for account issues, payment questions and data requests.
              </p>
            </div>
          </li>

          <li className="studio-card flex items-start gap-3 p-4">
            <span className={iconTile}>
              <MessageCircle className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="studio-label text-[var(--studio-muted)]">WhatsApp</p>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block text-sm font-semibold text-ink-800 hover:underline hover:underline-offset-4 dark:text-ink-100"
              >
                {WHATSAPP_DISPLAY}
              </a>
              <p className="mt-1 text-xs text-ink-500">Fastest for quick questions about a listing.</p>
            </div>
          </li>

          <li className="studio-card flex items-start gap-3 p-4">
            <span className={iconTile}>
              <ShieldAlert className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="studio-label text-[var(--studio-muted)]">Report a listing</p>
              <p className="mt-1 text-sm text-ink-700 dark:text-ink-200">Use the report button</p>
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
    </div>
  );
}
