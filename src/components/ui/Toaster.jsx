"use client";

import { Toaster as SonnerToaster } from "sonner";

// Studio palette: bone paper, graphite ink, olive/lime accents for the status types.
export function Toaster() {
  return (
    <SonnerToaster
      position="top-center"
      closeButton
      toastOptions={{
        style: {
          background: "#f6f5ef",
          color: "#1b1d19",
          border: "1px solid #dadbd0",
          borderRadius: 15,
          fontFamily: '"Studio Sans", system-ui, sans-serif',
        },
        classNames: {
          success: "[&_[data-icon]]:text-brand-700",
          error: "[&_[data-icon]]:text-red-700",
          info: "[&_[data-icon]]:text-brand-700",
          warning: "[&_[data-icon]]:text-amber-700",
        },
      }}
    />
  );
}
