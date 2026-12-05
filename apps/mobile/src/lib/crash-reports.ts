/**
 * Crash reporting with Sentry (project sic-mobile, US region): crashes and errors only.
 *
 * What is NOT sent, by design (the privacy policy relies on this):
 * - no names, emails, amounts or group details: sendDefaultPii is off, and no user is attached
 * - no screenshots, screen recordings, view trees, performance tracing (no tracesSampleRate),
 *   logs or usage sessions
 * - no console output, and web addresses lose their query part (Supabase puts filters there)
 *
 * Off in development and in the browser. Sentry is required lazily so the web bundle and older
 * phone builds never load it at startup; without its native part it falls back to JS-only
 * reporting instead of crashing.
 */
import { Platform } from 'react-native';

import type { Breadcrumb, ErrorEvent } from '@sentry/react-native';

const DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

/** Drops the query string and fragment from a web address. */
function stripQuery(url: unknown): unknown {
  return typeof url === 'string' ? url.split(/[?#]/)[0] : url;
}

function scrubBreadcrumb(crumb: Breadcrumb): Breadcrumb | null {
  // Console messages can contain anything the app logged.
  if (crumb.category === 'console') return null;
  if (crumb.data && 'url' in crumb.data) {
    crumb.data = { ...crumb.data, url: stripQuery(crumb.data.url) };
  }
  return crumb;
}

function scrubEvent(event: ErrorEvent): ErrorEvent {
  delete event.user;
  delete event.server_name;
  if (event.request) {
    event.request = { url: stripQuery(event.request.url) as string | undefined };
  }
  return event;
}

let started = false;

export function startCrashReports(): void {
  if (started || !DSN || __DEV__ || Platform.OS === 'web') return;
  started = true;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Sentry = require('@sentry/react-native') as typeof import('@sentry/react-native');
    Sentry.init({
      dsn: DSN,
      environment: 'production',
      sendDefaultPii: false,
      attachScreenshot: false,
      attachViewHierarchy: false,
      enableAutoSessionTracking: false,
      enableLogs: false,
      beforeBreadcrumb: scrubBreadcrumb,
      beforeSend: scrubEvent,
    });
  } catch {
    // Crash reporting must never stop the app from starting.
  }
}
