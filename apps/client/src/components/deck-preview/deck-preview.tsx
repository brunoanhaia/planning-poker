import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import { CardValue } from '@planitpoker/shared';
import React from 'react';

import { useTranslation } from '../../i18n/use-translation';

/** Height of a showcase card, in pixels. */
const LARGE_CARD_HEIGHT = 64;

/** Minimum width of a showcase card, in pixels. */
const LARGE_CARD_MIN_WIDTH = 44;

export interface DeckPreviewProps {
    /** Cards to render, in deck order. */
    values: readonly CardValue[];
    /**
     * `large` renders the landing-page showcase; `small` the inline list under
     * a deck picker, where the chips must not push the form down.
     */
    variant?: 'large' | 'small';
}

/**
 * The cards of a deck as read-only chips.
 *
 * A flat list, not a set of controls: the deck is chosen in the select above,
 * so these chips only let a sighted user compare decks at a glance. The list
 * keeps that information available to a screen reader through the shared
 * label and one list item per card.
 */
export const DeckPreview: React.FC<DeckPreviewProps> = ({ values, variant = 'small' }) => {
    const { t } = useTranslation();
    const theme = useTheme();
    const isLarge = variant === 'large';

    return (
        <Stack
            aria-label={t('deck.aria.cards')}
            direction="row"
            role="list"
            spacing={isLarge ? 1 : 0.5}
            sx={{ flexWrap: 'wrap' }}
            useFlexGap
        >
            {values.map((value) => (
                <Chip
                    key={String(value)}
                    label={value}
                    role="listitem"
                    size="small"
                    sx={
                        isLarge
                            ? {
                                  fontSize: theme.typography.h5.fontSize,
                                  height: LARGE_CARD_HEIGHT,
                                  minWidth: LARGE_CARD_MIN_WIDTH,
                                  px: 1.25,
                              }
                            : undefined
                    }
                    variant="outlined"
                />
            ))}
        </Stack>
    );
};
