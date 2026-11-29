/**
 * Building blocks for the in-app help guides (app/help/*): numbered steps, and small drawings of
 * the app's buttons (not tappable), with a coral ring on the one to tap. Keep each guide's wording
 * in step with the screen it describes.
 */
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { Card, Text } from '@/components/ui';
import { radius, space, useColors } from '@/theme';

/** Bold words inside a step's text: the names of things on screen. */
export function B({ children }: { children: ReactNode }) {
  const c = useColors();
  return (
    <Text variant="body" color={c.text} style={{ fontWeight: '700', fontSize: 15 }}>
      {children}
    </Text>
  );
}

/** Bold words inside a caption. */
export function BSmall({ children }: { children: ReactNode }) {
  return (
    <Text variant="caption" style={{ fontWeight: '700' }}>
      {children}
    </Text>
  );
}

export function Step({
  n,
  title,
  children,
  picture,
  after,
  tip,
}: {
  n: number;
  title: ReactNode;
  children: ReactNode;
  picture?: ReactNode;
  after?: ReactNode;
  /** A handy extra, in its own lavender box with a light bulb. */
  tip?: ReactNode;
}) {
  const c = useColors();
  return (
    <Card style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            backgroundColor: c.primary,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text variant="label" color={c.onPrimary} style={{ fontWeight: '800' }}>
            {n}
          </Text>
        </View>
        <View style={{ flex: 1, gap: space.xs }}>
          <Text variant="heading" accessibilityRole="header">
            {title}
          </Text>
          <Text muted style={{ fontSize: 15, lineHeight: 21 }}>
            {children}
          </Text>
        </View>
      </View>
      {picture ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ backgroundColor: c.bg, borderRadius: radius.md, padding: space.md, gap: space.sm }}>
          {picture}
        </View>
      ) : null}
      {after ? (
        <Text variant="caption" muted style={{ lineHeight: 19 }}>
          {after}
        </Text>
      ) : null}
      {tip ? (
        <View
          style={{
            flexDirection: 'row',
            gap: space.sm,
            alignItems: 'flex-start',
            backgroundColor: c.surfaceAlt,
            borderRadius: radius.md,
            padding: space.md,
          }}>
          <MaterialIcons name="lightbulb-outline" size={18} color={c.primary} style={{ marginTop: 1 }} />
          <Text variant="caption" style={{ flex: 1, lineHeight: 19 }}>
            <Text variant="caption" style={{ fontWeight: '700' }}>
              Tip:{' '}
            </Text>
            {tip}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

/** The coral ring around the thing to tap. */
export function useGlow(width = 4): ViewStyle {
  const c = useColors();
  return { outlineWidth: width, outlineColor: c.warm, outlineStyle: 'solid' };
}

/** A drawing of a button (not tappable). `glow` rings the one to tap. */
export function FakeButton({
  label,
  kind = 'primary',
  glow,
  style,
}: {
  label: string;
  kind?: 'primary' | 'soft' | 'plain';
  glow?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const ring = useGlow();
  const bg = kind === 'primary' ? c.primary : kind === 'soft' ? c.surfaceAlt : c.surface;
  const fg = kind === 'primary' ? c.onPrimary : c.text;
  return (
    <View
      style={[
        {
          backgroundColor: bg,
          borderRadius: radius.md,
          paddingVertical: 11,
          paddingHorizontal: space.lg,
          alignItems: 'center',
          borderWidth: kind === 'plain' ? 1 : 0,
          borderColor: c.border,
        },
        glow ? ring : null,
        style,
      ]}>
      <Text variant="label" color={fg} style={{ fontWeight: '700' }}>
        {label}
      </Text>
    </View>
  );
}

/** A drawing of a chip or pill (a person, a suggestion). */
export function FakeChip({ label, on, glow }: { label: string; on: boolean; glow?: boolean }) {
  const c = useColors();
  const ring = useGlow(3);
  return (
    <View
      style={[
        {
          backgroundColor: on ? c.primary : c.surface,
          borderRadius: radius.pill,
          borderWidth: on ? 0 : 1,
          borderColor: c.border,
          paddingVertical: 6,
          paddingHorizontal: space.md,
        },
        glow ? ring : null,
      ]}>
      <Text variant="label" color={on ? c.onPrimary : c.text}>
        {label}
      </Text>
    </View>
  );
}

/** A drawing of a text box, with what's typed in it (or its placeholder, greyed). */
export function FakeField({ text, placeholder, glow }: { text?: string; placeholder?: string; glow?: boolean }) {
  const c = useColors();
  const ring = useGlow(3);
  return (
    <View
      style={[
        {
          backgroundColor: c.surface,
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: radius.sm,
          paddingVertical: space.sm + 2,
          paddingHorizontal: space.md,
        },
        glow ? ring : null,
      ]}>
      <Text variant="label" muted={!text} style={{ fontWeight: text ? '600' : '400' }}>
        {text ?? placeholder}
      </Text>
    </View>
  );
}

/** A small caption above a drawing: the screen's heading, so people know where they are. */
export function FakeHeading({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <View style={{ gap: 2 }}>
      {eyebrow ? (
        <Text variant="caption" muted>
          {eyebrow}
        </Text>
      ) : null}
      <Text variant="heading" style={{ fontWeight: '800' }}>
        {title}
      </Text>
    </View>
  );
}

export function Problem({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ paddingVertical: space.md, gap: 3 }}>
      <Text variant="label" style={{ fontWeight: '700' }}>
        {title}
      </Text>
      <Text variant="caption" muted style={{ lineHeight: 19 }}>
        {children}
      </Text>
    </View>
  );
}
