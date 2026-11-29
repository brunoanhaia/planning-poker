import { AVATAR_COLORS } from '@planitpoker/shared';

import { TranslationKey } from '../../i18n/dictionary';

type AvatarColorValue = (typeof AVATAR_COLORS)[number];

/**
 * Human-readable name of every selectable player colour.
 *
 * A `Record` over the shared palette is deliberate: adding a colour to
 * `AVATAR_COLORS` without naming it here is a compile error, so a swatch can
 * never ship with a hex code as its accessible name.
 */
export const COLOR_NAME_KEYS: Record<AvatarColorValue, TranslationKey> = {
    '#6366f1': 'profile.color.indigo',
    '#ec4899': 'profile.color.pink',
    '#8b5cf6': 'profile.color.violet',
    '#3b82f6': 'profile.color.blue',
    '#10b981': 'profile.color.emerald',
    '#f59e0b': 'profile.color.amber',
    '#ef4444': 'profile.color.red',
    '#14b8a6': 'profile.color.teal',
};
