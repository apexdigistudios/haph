import { cn } from "../../utils/cn";

interface WhatsAppIconProps {
  className?: string;
  /** Accessible label. Leave empty for decorative use next to text. */
  title?: string;
}

/**
 * Official WhatsApp silhouette: speech bubble ring + handset, in brand green.
 * Inline SVG so it stays crisp at any size with no external image requests.
 */
export function WhatsAppIcon({ className, title }: WhatsAppIconProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("h-4 w-4 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title && <title>{title}</title>}
      {/* Speech bubble ring */}
      <path
        fill="#25D366"
        d="M16.04 3C8.86 3 3.04 8.82 3.04 16c0 2.29.6 4.53 1.73 6.5L3 29l6.65-1.74A12.94 12.94 0 0 0 16.04 29C23.2 29 29 23.18 29 16S23.2 3 16.04 3Zm0 23.6c-2.02 0-4-.54-5.73-1.57l-.41-.24-3.95 1.03 1.06-3.85-.27-.42A10.54 10.54 0 0 1 5.45 16c0-5.84 4.76-10.6 10.6-10.6 5.83 0 10.58 4.76 10.58 10.6 0 5.85-4.75 10.6-10.59 10.6Z"
      />
      {/* Handset */}
      <path
        fill="#25D366"
        d="M22.4 18.74c-.33-.17-1.96-.97-2.26-1.08-.3-.11-.53-.16-.75.17-.22.33-.86 1.08-1.06 1.3-.2.22-.39.24-.72.08-.33-.17-1.4-.52-2.66-1.65-.98-.88-1.65-1.96-1.84-2.29-.2-.33-.02-.5.14-.67.15-.15.33-.39.5-.58.16-.2.22-.33.33-.55.11-.22.06-.42-.03-.58-.08-.17-.75-1.8-1.02-2.46-.27-.65-.55-.56-.75-.57h-.64c-.22 0-.58.08-.88.41-.3.33-1.15 1.12-1.15 2.74 0 1.61 1.18 3.17 1.34 3.39.17.22 2.32 3.55 5.62 4.98.78.34 1.4.54 1.88.69.79.25 1.51.22 2.08.13.63-.09 1.96-.8 2.24-1.58.28-.77.28-1.44.2-1.58-.09-.14-.32-.22-.65-.39Z"
      />
    </svg>
  );
}

/** Clean email envelope, badge-ready. */
export function MailIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-4 w-4 shrink-0", className)}
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  );
}

/** Clean calendar, badge-ready. */
export function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-4 w-4 shrink-0", className)}
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="4.5" width="18" height="16" rx="2.5" />
      <path d="M8 2.5v4M16 2.5v4M3 10h18M9.5 15l2 2 3.5-3.5" />
    </svg>
  );
}

/**
 * "Results & booked calls sent straight to your WhatsApp & Email" pill.
 * Used under the hero search bar and in the closing CTA.
 */
export function WhatsAppEmailBadge({
  label = "Results & booked calls sent straight to your WhatsApp & Email",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[12px] font-semibold leading-snug text-ink sm:text-[12.5px]",
        className
      )}
    >
      <span className="inline-flex shrink-0 items-center -space-x-1">
        <WhatsAppIcon className="h-4 w-4" />
        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-white text-ink ring-1 ring-emerald-200">
          <MailIcon className="h-2.5 w-2.5" />
        </span>
      </span>
      <span className="min-w-0">{label}</span>
    </span>
  );
}
