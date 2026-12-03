import { CloseOutlined } from '@ant-design/icons';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { DECK_TYPES, DeckType, PRESET_DECKS } from '@planitpoker/shared';
import React, { useRef, useState } from 'react';

import { useSocket } from '../../context/socket-context/use-socket';
import { deckLabelKey } from '../../i18n/dictionary';
import { useTranslation } from '../../i18n/use-translation';
import { AppButton } from '../app-button/app-button';
import {
    CustomDeckError,
    hasSameCards,
    parseCustomDeck,
    validateCustomDeck,
} from '../deck-select/deck-select.utils';

/** Fallback cards offered when a custom deck parses to nothing usable. */
const FALLBACK_CUSTOM_DECK: (number | string)[] = [1, 2, 3, 5, 8];

export interface RoomSettingsModalProps {
    /** Closes the modal without applying anything. */
    onClose: () => void;
    /** Whether the modal is visible. */
    open: boolean;
}

/**
 * Admin-only room configuration: title, deck, auto-reveal and room lock.
 *
 * Each switch is a labelled control reachable by keyboard, and the form stacks
 * so a long deck preview never overlaps the controls.
 */
export const RoomSettingsModal: React.FC<RoomSettingsModalProps> = ({ onClose, open }) => {
    const {
        changeDeck,
        endSession,
        isAdmin,
        roomState,
        toggleAutoReveal,
        toggleLockRoom,
        updateRoomTitle,
    } = useSocket();
    const { t } = useTranslation();

    const [titleDraft, setTitleDraft] = useState<null | string>(null);
    const [deckTypeDraft, setDeckTypeDraft] = useState<null | DeckType>(null);
    const [customDeckDraft, setCustomDeckDraft] = useState<null | string>(null);
    const [customDeckError, setCustomDeckError] = useState<CustomDeckError | null>(null);
    const [isEndConfirmOpen, setIsEndConfirmOpen] = useState(false);
    const customDeckInputRef = useRef<HTMLInputElement>(null);

    if (!roomState || !isAdmin) {
        return null;
    }

    // The server freezes every content change once the session ends; the
    // dialog mirrors that instead of offering actions that would be refused.
    const isReadOnly = roomState.isEnded;

    // The fields fall back to the live room, so a value changed elsewhere — a
    // room renamed from the navbar, a deck switched by another administrator —
    // is picked up instead of being overwritten by a draft from an earlier
    // room. Only an actual edit enters the drafts.
    const title = titleDraft ?? roomState.title;
    const deckType = deckTypeDraft ?? roomState.deckType;
    const customDeck =
        customDeckDraft ?? roomState.customDeck?.join(', ') ?? FALLBACK_CUSTOM_DECK.join(', ');

    const handleSave = () => {
        if (isReadOnly) {
            return;
        }

        // Validate before dispatching anything: a rejected deck must not apply
        // the title change on the way out and leave the dialog half-applied.
        const parsedCustomDeck = deckType === 'custom' ? parseCustomDeck(customDeck) : null;
        const customDeckRule = parsedCustomDeck ? validateCustomDeck(parsedCustomDeck) : null;
        if (customDeckRule) {
            setCustomDeckError(customDeckRule);
            // The alert is announced, and focus moves to the field that needs
            // fixing so keyboard and screen-reader users land on the cause.
            customDeckInputRef.current?.focus();
            return;
        }

        if (title.trim() && title.trim() !== roomState.title) {
            updateRoomTitle(title.trim());
        }

        if (parsedCustomDeck) {
            if (
                deckType !== roomState.deckType ||
                !hasSameCards(parsedCustomDeck, roomState.customDeck)
            ) {
                changeDeck('custom', parsedCustomDeck);
            }
        } else if (deckType !== roomState.deckType) {
            changeDeck(deckType);
        }

        // Applying discards the drafts, so the fields fall back to the live room
        // instead of keeping a value the server may have rejected — or that
        // another administrator changed in the meantime.
        setTitleDraft(null);
        setDeckTypeDraft(null);
        setCustomDeckDraft(null);
        setCustomDeckError(null);
        setIsEndConfirmOpen(false);
        onClose();
    };

    const handleEndSession = () => {
        setIsEndConfirmOpen(false);
        endSession();
        onClose();
    };

    /** Dismisses the dialog and drops a validation error from the previous attempt. */
    const handleCancel = () => {
        setCustomDeckError(null);
        setIsEndConfirmOpen(false);
        onClose();
    };

    return (
        <>
            <Dialog
                aria-labelledby="room-settings-dialog-title"
                fullWidth
                maxWidth="sm"
                onClose={handleCancel}
                open={open}
            >
                <DialogTitle
                    id="room-settings-dialog-title"
                    sx={{
                        alignItems: 'center',
                        display: 'flex',
                        gap: 1,
                        justifyContent: 'space-between',
                    }}
                >
                    {t('settings.title')}
                    <IconButton aria-label={t('common.close')} onClick={handleCancel} size="small">
                        <CloseOutlined aria-hidden />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Stack spacing={1.5}>
                        <Typography color="text.secondary" variant="body2">
                            {t('settings.description')}
                        </Typography>

                        {isReadOnly && <Alert severity="info">{t('settings.readOnly')}</Alert>}

                        <Stack spacing={0.5}>
                            <label htmlFor="room-settings-title">{t('nav.roomTitle')}</label>
                            <TextField
                                disabled={isReadOnly}
                                fullWidth
                                id="room-settings-title"
                                onChange={(event) => setTitleDraft(event.target.value)}
                                size="small"
                                value={title}
                            />
                        </Stack>

                        <Stack spacing={0.5}>
                            <label htmlFor="room-settings-deck">{t('settings.deck')}</label>
                            {/* MUI renders every option in the menu, so the whole
                                list is in the accessibility tree and each
                                `role="option"` stays queryable in tests. */}
                            <TextField
                                disabled={isReadOnly}
                                fullWidth
                                id="room-settings-deck"
                                onChange={(event) => {
                                    setDeckTypeDraft(event.target.value as DeckType);
                                    setCustomDeckError(null);
                                }}
                                select
                                size="small"
                                slotProps={{
                                    select: {
                                        inputProps: { 'aria-label': t('settings.deck') },
                                    },
                                }}
                                value={deckType}
                            >
                                {DECK_TYPES.map((option) => (
                                    <MenuItem key={option} value={option}>
                                        {t(deckLabelKey(option))}
                                    </MenuItem>
                                ))}
                            </TextField>
                        </Stack>

                        {deckType === 'custom' ? (
                            <Stack spacing={0.5}>
                                <label htmlFor="room-settings-custom-deck">
                                    {t('settings.customCards')}
                                </label>
                                <TextField
                                    disabled={isReadOnly}
                                    error={Boolean(customDeckError)}
                                    fullWidth
                                    id="room-settings-custom-deck"
                                    inputRef={customDeckInputRef}
                                    onChange={(event) => {
                                        setCustomDeckDraft(event.target.value);
                                        setCustomDeckError(null);
                                    }}
                                    placeholder={t('settings.customCards.placeholder')}
                                    size="small"
                                    slotProps={{
                                        htmlInput: {
                                            'aria-describedby': customDeckError
                                                ? 'room-settings-custom-deck-error'
                                                : undefined,
                                            'aria-invalid': Boolean(customDeckError),
                                        },
                                    }}
                                    value={customDeck}
                                />
                                {/* The live region stays mounted: a region
                                    inserted with its content already inside is
                                    often skipped by screen readers, so only the
                                    message is conditional. */}
                                <Typography
                                    color="error"
                                    component="span"
                                    id="room-settings-custom-deck-error"
                                    role="alert"
                                    variant="body2"
                                >
                                    {customDeckError
                                        ? t(customDeckError.key, customDeckError.params)
                                        : ''}
                                </Typography>
                            </Stack>
                        ) : (
                            <Typography color="text.secondary" variant="body2">
                                {t('settings.preview', {
                                    cards: PRESET_DECKS[deckType].join('  ·  '),
                                })}
                            </Typography>
                        )}

                        <Divider />

                        <Stack
                            direction="row"
                            spacing={1}
                            sx={{
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                justifyContent: 'space-between',
                            }}
                            useFlexGap
                        >
                            <Stack spacing={0.25}>
                                <Typography>{t('settings.autoReveal')}</Typography>
                                <Typography color="text.secondary" variant="body2">
                                    {t('settings.autoReveal.hint')}
                                </Typography>
                            </Stack>
                            <Switch
                                checked={roomState.autoReveal}
                                disabled={isReadOnly}
                                onChange={toggleAutoReveal}
                                slotProps={{
                                    input: { 'aria-label': t('settings.autoReveal') },
                                }}
                            />
                        </Stack>

                        <Stack
                            direction="row"
                            spacing={1}
                            sx={{
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                justifyContent: 'space-between',
                            }}
                            useFlexGap
                        >
                            <Stack spacing={0.25}>
                                <Typography>{t('settings.lock')}</Typography>
                                <Typography color="text.secondary" variant="body2">
                                    {t('settings.lock.hint')}
                                </Typography>
                            </Stack>
                            <Switch
                                checked={roomState.isLocked}
                                disabled={isReadOnly}
                                onChange={toggleLockRoom}
                                slotProps={{ input: { 'aria-label': t('settings.lock') } }}
                            />
                        </Stack>

                        <Divider />

                        {!roomState.isEnded && (
                            <Stack direction="row">
                                <AppButton
                                    color="error"
                                    fullWidthOnMobile
                                    onClick={() => setIsEndConfirmOpen(true)}
                                    variant="outlined"
                                >
                                    {t('settings.end')}
                                </AppButton>
                            </Stack>
                        )}
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <AppButton onClick={handleCancel} variant="outlined">
                        {t('common.cancel')}
                    </AppButton>
                    <AppButton disabled={isReadOnly} onClick={handleSave} variant="contained">
                        {t('settings.apply')}
                    </AppButton>
                </DialogActions>
            </Dialog>

            <Dialog
                aria-labelledby="room-settings-end-confirm-title"
                onClose={() => setIsEndConfirmOpen(false)}
                open={open && isEndConfirmOpen}
            >
                <DialogTitle id="room-settings-end-confirm-title">
                    {t('settings.end.confirm')}
                </DialogTitle>
                <DialogActions>
                    <AppButton onClick={() => setIsEndConfirmOpen(false)} variant="text">
                        {t('common.cancel')}
                    </AppButton>
                    <AppButton color="error" onClick={handleEndSession} variant="contained">
                        {t('settings.end.ok')}
                    </AppButton>
                </DialogActions>
            </Dialog>
        </>
    );
};
