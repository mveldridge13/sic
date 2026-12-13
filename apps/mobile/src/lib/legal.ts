/**
 * The legal pages on sic-app.com, opened from sign-up and Profile.
 * Both stores want the privacy policy reachable from sign-up and from settings.
 */
import { Linking } from 'react-native';

export const TERMS_URL = 'https://sic-app.com/terms';
export const PRIVACY_URL = 'https://sic-app.com/privacy';

/** Saved with the account at sign-up, so we know which Terms someone agreed to. */
export const TERMS_VERSION = '2026-12';

export function openLegalPage(url: string): void {
  Linking.openURL(url).catch(() => {
    // Nothing to do: the page is also linked from sic-app.com.
  });
}
