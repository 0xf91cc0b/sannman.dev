import type { PostHog } from "posthog-js";

let client: Promise<PostHog | undefined> | undefined;

export function loadPostHog() {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (!token) return;

  client ??= import("posthog-js")
    .then(({ default: posthog }) => posthog.init(token, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      defaults: "2026-05-30",
      autocapture: { dom_event_allowlist: ["click"], element_allowlist: ["a"] },
      disable_session_recording: true,
    }))
    .catch(() => {
      // A blocked analytics chunk should never interrupt the portfolio.
      client = undefined;
      return undefined;
    });
  return client;
}
