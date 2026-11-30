import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { DECK_TYPES, DeckType } from '@planitpoker/shared';
import React, { useEffect, useRef } from 'react';

import { deckLabelKey } from '../../i18n/dictionary';
import { useTranslation } from '../../i18n/use-translation';
import { DeckPreview } from '../deck-preview/deck-preview';
import { deckCards } from './deck-select.utils';

export interface DeckSelectProps {
    /** Raw comma separated custom cards. */
    customDeck: string;
    /** Translated validation message, or `null` while the field is valid. */
    customDeckError: null | string;
    /** DOM id of the custom-cards field; the error message derives from it. */
    customDeckId: string;
    /** Label of the custom-cards field. */
    customLabel: string;
    /** DOM id of the deck picker. */
    deckId: string;
    /** Currently selected deck. */
    deckType: DeckType;
    /** Label of the deck picker. */
    label: string;
    /** Called with the raw custom-deck text on every edit. */
    onCustomDeckChange: (value: string) => void;
    /** Called with the newly selected deck. */
    onDeckTypeChange: (deckType: DeckType) => void;
}

/**
 * Deck picker shared by the create-session form and the in-room setup screen.
 *
 * It is fully controlled: callers own the selected deck, the custom-deck draft
 * and the validation message, because those differ between the two flows.
 */
export const DeckSelect: React.FC<DeckSelectProps> = ({
    customDeck,
    customDeckError,
    customDeckId,
    customLabel,
    deckId,
    deckType,
    label,
    onCustomDeckChange,
    onDeckTypeChange,
}) => {
    const { t } = useTranslation();
    const errorId = `${customDeckId}-error`;
    const customDeckInputRef = useRef<HTMLInputElement>(null);

    // The parent sets the error after a submit; focus the field so keyboard and
    // screen-reader users land on the value that needs fixing.
    useEffect(() => {
        if (customDeckError) {
            customDeckInputRef.current?.focus();
        }
    }, [customDeckError]);

    return (
        <Stack spacing={1.5}>
            <Stack spacing={1}>
                <label htmlFor={deckId}>{label}</label>
                {/* MUI renders every option in the menu, so the whole list is
                    in the accessibility tree and each `role="option"` stays
                    queryable in tests. */}
                <TextField
                    fullWidth
                    id={deckId}
                    onChange={(event) => onDeckTypeChange(event.target.value as DeckType)}
                    select
                    size="small"
                    slotProps={{ select: { inputProps: { 'aria-label': label } } }}
                    value={deckType}
                >
                    {DECK_TYPES.map((option) => (
                        <MenuItem key={option} value={option}>
                            {t(deckLabelKey(option))}
                        </MenuItem>
                    ))}
                </TextField>
                <DeckPreview values={deckCards(deckType, t('create.deck.custom'))} />
            </Stack>

            {deckType === 'custom' && (
                <Stack spacing={1}>
                    <label htmlFor={customDeckId}>{customLabel}</label>
                    <TextField
                        error={Boolean(customDeckError)}
                        fullWidth
                        id={customDeckId}
                        inputRef={customDeckInputRef}
                        onChange={(event) => onCustomDeckChange(event.target.value)}
                        placeholder={t('create.customDeck.placeholder')}
                        size="small"
                        slotProps={{
                            htmlInput: {
                                'aria-describedby': customDeckError ? errorId : undefined,
                                'aria-invalid': Boolean(customDeckError),
                            },
                        }}
                        value={customDeck}
                    />
                    {/* The live region stays mounted: a region inserted with
                        its content already inside is often skipped by screen
                        readers, so only the message is conditional. */}
                    <Typography
                        color="error"
                        component="span"
                        id={errorId}
                        role="alert"
                        variant="body2"
                    >
                        {customDeckError ?? ''}
                    </Typography>
                </Stack>
            )}
        </Stack>
    );
};
