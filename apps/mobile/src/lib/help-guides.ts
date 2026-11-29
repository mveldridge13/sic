/**
 * The in-app help guides, by category, as listed on Profile → How to use sic. `words` holds the
 * other things people might search for (button names, what's in the steps), so search finds a
 * guide by more than its title. Add a guide here when its screen is added under app/help/.
 */
import type MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ComponentProps } from 'react';

export type HelpGuide = {
  href: '/help/create-group' | '/help/join-group' | '/help/scan-receipt';
  icon: ComponentProps<typeof MaterialIcons>['name'];
  title: string;
  detail: string;
  words: string;
};

export const HELP_CATEGORIES: { title: string; icon: HelpGuide['icon']; guides: HelpGuide[] }[] = [
  {
    title: 'Groups',
    icon: 'groups',
    guides: [
      {
        href: '/help/create-group',
        icon: 'group-add',
        title: 'Create a group',
        detail: '8 steps · about 1 minute',
        words:
          'new group make start trip home housemates family dining other who’s in people friends add someone new contacts type a name name call it currency change create invite link share',
      },
      {
        href: '/help/join-group',
        icon: 'link',
        title: 'Join a group',
        detail: '2 ways · about 1 minute',
        words:
          'join invite invited link code paste open in the app continue in browser create account sign up sign in expired fresh new invite added by name copy',
      },
    ],
  },
  {
    title: 'Receipt scanning',
    icon: 'photo-camera',
    guides: [
      {
        href: '/help/scan-receipt',
        icon: 'photo-camera',
        title: 'Scan a receipt',
        detail: '8 steps · about 2 minutes',
        words:
          'receipt photo camera scan picture add expense items who had it untick add item remove not shared evenly count coke quantity tax tip save receipts handwritten total currency accept ai',
      },
    ],
  },
];

/** The guides matching a search, in category order. Every word typed must appear somewhere. */
export function searchGuides(query: string): HelpGuide[] {
  const words = query.toLowerCase().replace(/[’']/g, '').split(/\s+/).filter(Boolean);
  const all = HELP_CATEGORIES.flatMap((c) => c.guides.map((g) => ({ g, text: `${c.title} ${g.title} ${g.words}`.toLowerCase().replace(/[’']/g, '') })));
  return all.filter(({ text }) => words.every((w) => text.includes(w))).map(({ g }) => g);
}
