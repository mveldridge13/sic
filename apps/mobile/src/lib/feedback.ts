/**
 * Profile → Send feedback. The message goes to the send-feedback function, which saves it and emails
 * it to feedback@sic-app.com with the person's email as reply-to.
 */
import Constants from 'expo-constants';
import { FunctionsHttpError } from '@supabase/supabase-js';
import type * as Manipulator from 'expo-image-manipulator';
import type * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { canScanReceipts } from '@/lib/receipts';
import { supabase } from '@/lib/supabase';

/**
 * Same packages as receipt scanning, so older phone builds without them just don't offer a
 * screenshot. In a browser both packages work (a file picker and a canvas).
 */
export const canAttachScreenshot = Platform.OS === 'web' || canScanReceipts;

/* eslint-disable @typescript-eslint/no-require-imports */
const picker = () => require('expo-image-picker') as typeof ImagePicker;
const manipulator = () => require('expo-image-manipulator') as typeof Manipulator;
/* eslint-enable @typescript-eslint/no-require-imports */

const MAX_SIDE = 1600;

export type Screenshot = { uri: string; base64: string };

/** Pick a picture from the phone's photos, shrunk to a JPEG. Null if they cancel. */
export async function pickScreenshot(): Promise<Screenshot | null> {
  if (!canAttachScreenshot) return null;
  const ImagePicker = picker();
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('sic needs your photos to add a screenshot. You can turn it on in your phone’s Settings.');
  }
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  const photo = result.canceled ? null : result.assets[0];
  if (!photo) return null;

  const { ImageManipulator, SaveFormat } = manipulator();
  const context = ImageManipulator.manipulate(photo.uri);
  if (Math.max(photo.width, photo.height) > MAX_SIDE) {
    context.resize(photo.width >= photo.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  if (!saved.base64) throw new Error('Couldn’t add that picture. Please try another.');
  return { uri: saved.uri, base64: saved.base64 };
}

/** The browser, in a few words: "Chrome 142 on macOS". */
function browserName(): string | null {
  if (typeof navigator === 'undefined') return null;
  const ua = navigator.userAgent;
  const browser =
    ua.match(/(Edg|OPR|SamsungBrowser|Firefox|Chrome|CriOS|FxiOS)\/(\d+)/) ?? (/Safari\//.test(ua) ? ua.match(/(Version)\/(\d+)/) : null);
  const names: Record<string, string> = { Edg: 'Edge', OPR: 'Opera', CriOS: 'Chrome', FxiOS: 'Firefox', Version: 'Safari' };
  const name = browser ? `${names[browser[1]] ?? browser[1]} ${browser[2]}` : 'Browser';
  const os = /iPhone|iPad/.test(ua)
    ? 'iOS'
    : /Android/.test(ua)
      ? 'Android'
      : /Mac OS X/.test(ua)
        ? 'macOS'
        : /Windows/.test(ua)
          ? 'Windows'
          : /Linux/.test(ua)
            ? 'Linux'
            : null;
  return os ? `${name} on ${os}` : name;
}

/** The phone (or browser) and app version, so a problem can be matched to a build. */
function deviceDetails() {
  if (Platform.OS === 'web') {
    return { appVersion: Constants.expoConfig?.version ?? null, platform: 'web', device: browserName() };
  }
  const constants = Platform.constants as { Brand?: string; Model?: string };
  const device = [constants.Brand, constants.Model].filter(Boolean).join(' ') || null;
  return {
    appVersion: Constants.expoConfig?.version ?? null,
    platform: `${Platform.OS} ${Platform.Version}`,
    device,
  };
}

export type FeedbackKind = 'product' | 'support';

/** Send it. Throws with a message that's fine to show. */
export async function sendFeedback(feedback: {
  kind: FeedbackKind;
  message: string;
  details: string;
  screenshot: Screenshot | null;
}): Promise<void> {
  const { error } = await supabase.functions.invoke('send-feedback', {
    body: {
      kind: feedback.kind,
      message: feedback.message,
      details: feedback.details || null,
      screenshot: feedback.screenshot?.base64 ?? null,
      ...deviceDetails(),
    },
  });
  if (!error) return;
  let text = 'Couldn’t send your feedback. Check your connection and try again.';
  if (error instanceof FunctionsHttpError) {
    try {
      const body = (await error.context.json()) as { error?: string };
      if (body.error) text = body.error;
    } catch {
      // Keep the general message.
    }
  }
  throw new Error(text);
}
