import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { DeckType, MAX_TITLE_LENGTH } from '@planitpoker/shared';
import React, { useState } from 'react';

import { useTranslation } from '../../i18n/use-translation';
import { AppButton } from '../app-button/app-button';
import { DeckSelect } from '../deck-select/deck-select';
import { parseCustomDeck, validateCustomDeck } from '../deck-select/deck-select.utils';

export interface CreateSessionFormProps {
    /** Disables the submit button until a display name has been captured. */
    disabled: boolean;
    /** Shows the pending-transport spinner while the create request is queued or in flight. */
    loading?: boolean;
    /** Called with the trimmed session title (possibly empty) and the selected deck, including custom cards when selected. */
    onSubmit: (title: string, deckType: DeckType, customDeck?: (number | string)[]) => void;
}

/**
 * Step 2 of the "create a room" flow: the optional session title and the deck.
 */
export const CreateSessionForm: React.FC<CreateSessionFormProps> = ({
    disabled,
    loading = false,
    onSubmit,
}) => {
    const { t } = useTranslation();
    const [roomTitle, setRoomTitle] = useState('');
    const [deckType, setDeckType] = useState<DeckType>('fibonacci');
    const [customDeck, setCustomDeck] = useState('');
    const [customDeckError, setCustomDeckError] = useState<null | string>(null);

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        if (deckType !== 'custom') {
            onSubmit(roomTitle.trim(), deckType);
            return;
        }

        const cards = parseCustomDeck(customDeck);
        const error = validateCustomDeck(cards);
        if (error) {
            setCustomDeckError(t(error.key, error.params));
            return;
        }
        setCustomDeckError(null);
        onSubmit(roomTitle.trim(), deckType, cards);
    };

    return (
        <form onSubmit={handleSubmit}>
            <Stack spacing={1.5}>
                <Stack spacing={0.5}>
                    <label htmlFor="create-session-title">{t('create.title')}</label>
                    <TextField
                        id="create-session-title"
                        onChange={(event) => setRoomTitle(event.target.value)}
                        placeholder={t('create.title.placeholder')}
                        size="small"
                        slotProps={{ htmlInput: { maxLength: MAX_TITLE_LENGTH } }}
                        value={roomTitle}
                    />
                </Stack>

                <DeckSelect
                    customDeck={customDeck}
                    customDeckError={customDeckError}
                    customDeckId="create-session-custom-deck"
                    customLabel={t('create.customDeck')}
                    deckId="create-session-deck"
                    deckType={deckType}
                    label={t('create.deck')}
                    onCustomDeckChange={(value) => {
                        setCustomDeck(value);
                        setCustomDeckError(null);
                    }}
                    onDeckTypeChange={(nextDeckType) => {
                        setDeckType(nextDeckType);
                        setCustomDeckError(null);
                    }}
                />

                {/* The primary action always stays on one line. A label that
                    does not fit is ellipsized instead of growing the button or
                    spilling outside it; the full text remains the accessible
                    name and is exposed through the native title. The height
                    matches every other button, so the wide entry action does
                    not read as a banner. */}
                <AppButton
                    disabled={disabled}
                    fullWidth
                    loading={loading}
                    sx={{ overflow: 'hidden' }}
                    title={t('create.submit')}
                    type="submit"
                    variant="contained"
                >
                    <Box
                        component="span"
                        sx={{
                            display: 'block',
                            minWidth: 0,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                        }}
                    >
                        {t('create.submit')}
                    </Box>
                </AppButton>
            </Stack>
        </form>
    );
};
