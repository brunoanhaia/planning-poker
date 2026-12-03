import { EyeOutlined } from '@ant-design/icons';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import React from 'react';

import { useSocket } from '../../context/socket-context/use-socket';
import { useTranslation } from '../../i18n/use-translation';
import { AppButton } from '../app-button/app-button';

/** Width of one vote card, so the deck wraps as a uniform grid. */
const CARD_WIDTH = 64;

/** Geometry shared by every vote card. */
const CARD_SX = {
    minWidth: CARD_WIDTH,
    px: 1,
    width: CARD_WIDTH,
};

/**
 * The voting deck.
 *
 * Cards wrap onto new lines instead of overflowing, so every estimate stays
 * clickable at 320px. Spectators get a notice with the one action that applies
 * to them rather than an unusable deck.
 */
export const CardDeck: React.FC = () => {
    const { currentUserId, roomState, submitVote, toggleSpectator } = useSocket();
    const { t } = useTranslation();

    if (!roomState) {
        return null;
    }

    const currentUser = roomState.participants.find((p) => p.id === currentUserId);

    if (currentUser?.isSpectator) {
        return (
            <Alert
                action={
                    <AppButton
                        fullWidthOnMobile
                        onClick={toggleSpectator}
                        startIcon={<EyeOutlined aria-hidden />}
                        variant="contained"
                    >
                        {t('deck.switchToVoter')}
                    </AppButton>
                }
                severity="info"
            >
                <Typography sx={{ fontWeight: 600 }}>{t('deck.observer.title')}</Typography>
                <Typography variant="body2">{t('deck.observer.desc')}</Typography>
            </Alert>
        );
    }

    return (
        <Stack spacing={1}>
            <Typography color="text.secondary">{t('deck.select')}</Typography>
            <Stack
                aria-label={t('deck.aria.cards')}
                direction="row"
                role="group"
                spacing={1}
                sx={{ flexWrap: 'wrap', justifyContent: 'center' }}
                useFlexGap
            >
                {roomState.activeDeck.map((value) => {
                    const isSelected = currentUser?.vote === value;

                    return (
                        <AppButton
                            aria-label={t('deck.aria.select', { value })}
                            aria-pressed={isSelected}
                            // A closed session takes no more votes; the server
                            // rejects them, so the deck stops offering them.
                            disabled={roomState.isEnded}
                            key={String(value)}
                            onClick={() => submitVote(value)}
                            size="small"
                            sx={CARD_SX}
                            variant={isSelected ? 'contained' : 'outlined'}
                        >
                            {value}
                        </AppButton>
                    );
                })}
            </Stack>
        </Stack>
    );
};
