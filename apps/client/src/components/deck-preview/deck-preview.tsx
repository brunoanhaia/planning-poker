import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import { CardValue } from '@planitpoker/shared';
import React from 'react';

import { useTranslation } from '../../i18n/use-translation';

/** Height of a showcase card, in pixels. */
const LARGE_CARD_HEIGHT = 64;

/** Width of a showcase card, in pixels. Every card takes the same footprint,
 *  so the showcase reads as a deck instead of a row of content-sized chips. */
const LARGE_CARD_WIDTH = 56;

/** Height of an inline preview chip, in pixels. */
const SMALL_CARD_HEIGHT = 24;

/** Minimum width of an inline preview chip, in pixels. Preset cards top out at
 *  three characters, so one width keeps the row even; the single custom-deck
 *  chip is free to grow to its label. */
const SMALL_CARD_WIDTH = 32;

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
            spacing={isLarge ? 1 : 0.25}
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
                                  justifyContent: 'center',
                                  lineHeight: 1,
                                  px: 0,
                                  width: LARGE_CARD_WIDTH,
                              }
                            : {
                                  height: SMALL_CARD_HEIGHT,
                                  justifyContent: 'center',
                                  lineHeight: 1,
                                  minWidth: SMALL_CARD_WIDTH,
                                  px: 0,
                                  // The stock 7px label padding is what made the
                                  // three-character cards overflow a 32px chip.
                                  '& .MuiChip-label': { px: 0.25 },
                              }
                    }
                    variant="outlined"
                />
            ))}
        </Stack>
    );
};
