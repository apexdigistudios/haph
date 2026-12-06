/**
 * Free-sample offer + sample-volume slider math.
 * There are no price tiers on the landing page — visitors preview their sample
 * volume first, then request it.
 *
 * Volume math: ~27% of reached buyers reply, and ~30% of those replies book a
 * meeting (the same rates used across the funnel copy).
 */

export const VOLUME_MIN = 20;
export const VOLUME_MAX = 500;
export const VOLUME_DEFAULT = 70;
/** Quick-pick step buttons under the slider. */
export const VOLUME_PRESETS = [35, 70, 150, 300] as const;

export const FREE_SAMPLE = {
  eyebrow: "Free sample",
  heading: "See your pipeline before you pay for it.",
  subtext:
    "Tell us what you sell and we'll show you a free sample — built for your business, with no obligation.",
  title: "Pipeline-as-a-Service",
  summary:
    "One done-for-you outbound engine. We build it, run it, and book qualified meetings on your calendar.",
  badge: "Free sample · no card needed",
  included: [
    "Buyer & signal matching (real team + smart AI)",
    "Multi-channel outreach setup",
    "Inbox delivery care & safe sending",
    "Message writing & reply sorting",
    "Booking link & simple progress updates",
    "Up to 2,500 personal messages / month",
  ],
  cta: "Request My Free Sample",
  note: "Takes about a minute · No payment details · No obligation",
  safety:
    "Your free sample, booked calls, and progress updates are planned for WhatsApp and email in a later phase — no login or dashboard needed.",
};

export const SLIDER_HEADER = "Preview sample volume";
export const SLIDER_NOTE =
  "Estimates are friendly planning numbers based on typical campaigns — closing deals is up to you.";

export interface VolumeMetrics {
  buyers: number;
  replies: number;
  meetings: number;
}

/** Buyers reached -> estimated replies (~27%) -> estimated meetings (~30% of replies). */
export function computeVolumeMetrics(buyers: number): VolumeMetrics {
  const clamped = Math.min(VOLUME_MAX, Math.max(VOLUME_MIN, Math.round(buyers)));
  const replies = Math.round(clamped * 0.27);
  const meetings = Math.round(replies * 0.3);
  return { buyers: clamped, replies, meetings };
}
