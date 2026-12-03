import {
    CopyOutlined,
    EditOutlined,
    LockOutlined,
    LogoutOutlined,
    SettingOutlined,
} from '@ant-design/icons';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import React from 'react';

import { useTranslation } from '../../i18n/use-translation';
import { ColorMode } from '../../theme/theme';
import { AppButton } from '../app-button/app-button';
import { BrandLogo } from '../brand-logo/brand-logo';
import { LanguageSwitcher } from '../language-switcher/language-switcher';
import { useNavbar } from './navbar.hooks';

/** Horizontal rhythm between the header content, in theme spacing units (8px). */
const HEADER_PADDING_INLINE = 2;

/** Vertical rhythm of the header content, in theme spacing units (8px). */
const HEADER_PADDING_BLOCK = 1.5;

/** Rendered size of the brand mark, in pixels. */
const BRAND_MARK_SIZE = 36;

/** Maximum characters accepted for a room title. */
const ROOM_TITLE_MAX_LENGTH = 80;

/** Width of the inline room title before it collapses to an ellipsis. The
 *  header has room for a longer name once it leaves the single-column phone
 *  layout, so the title uses it instead of hiding behind a tooltip. */
const ROOM_TITLE_MAX_WIDTH = { sm: 'min(40ch, 360px)', xs: 'min(26ch, 200px)' };

/** How long a copy result stays visible, in milliseconds. */
const SNACK_DURATION = 4000;

export interface NavbarProps {
    /** Currently rendered colour scheme. */
    colorMode: ColorMode;
    /** Opens the admin room settings modal. */
    onOpenSettings: () => void;
    /** Flips the application between the light and dark design tokens. */
    onToggleColorMode: () => void;
}

/**
 * The persistent application bar.
 *
 * A plain `<header>` element rather than a fixed-height bar: a bar that is
 * allowed to wrap onto several lines would then overflow on top of the panels
 * below it. Colours come from the active design tokens, so the bar follows the
 * colour scheme.
 *
 * Each cluster is allowed to wrap onto its own line before the next one, so the
 * header degrades from a single row into several rows instead of overlapping.
 */
export const Navbar: React.FC<NavbarProps> = ({ colorMode, onOpenSettings, onToggleColorMode }) => {
    const {
        closeRename,
        closeSnack,
        colorModeToggle,
        handleCopyLink,
        isAdmin,
        isEditingTitle,
        isSpectator,
        leaveRoom,
        newTitle,
        openRename,
        roomState,
        saveRename,
        setNewTitle,
        snack,
        spectatorHint,
        toggleSpectator,
    } = useNavbar(colorMode);
    const { t } = useTranslation();

    const submitRename = (event: React.KeyboardEvent): void => {
        if (event.key !== 'Enter') {
            return;
        }
        // Closing the dialog returns focus to its trigger; without this the
        // browser's default Enter action then activates that button and reopens
        // the dialog the keystroke just dismissed.
        event.preventDefault();
        saveRename();
    };

    return (
        <>
            <Stack
                component="header"
                direction="row"
                sx={{
                    alignItems: 'center',
                    backgroundColor: 'background.paper',
                    borderBlockEnd: '1px solid',
                    borderColor: 'divider',
                    flexWrap: 'wrap',
                    gap: 1.5,
                    justifyContent: 'space-between',
                    px: HEADER_PADDING_INLINE,
                    py: HEADER_PADDING_BLOCK,
                }}
            >
                <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }} useFlexGap>
                    <BrandLogo size={BRAND_MARK_SIZE} />
                    <Stack>
                        {/* The brand line is exactly as tall as the mark, so the
                            text is centred against the icon; the room title
                            stays on its own line underneath. */}
                        <Stack
                            direction="row"
                            sx={{ alignItems: 'center', minHeight: BRAND_MARK_SIZE }}
                        >
                            <Typography sx={{ fontWeight: 600 }} variant="body2">
                                {t('app.brand')}
                            </Typography>
                        </Stack>
                        {roomState && (
                            <Stack
                                direction="row"
                                spacing={0.5}
                                sx={{ alignItems: 'center' }}
                                useFlexGap
                            >
                                <Tooltip title={roomState.title}>
                                    <Typography
                                        color="text.secondary"
                                        noWrap
                                        sx={{ maxWidth: ROOM_TITLE_MAX_WIDTH }}
                                        variant="body2"
                                    >
                                        {roomState.title}
                                    </Typography>
                                </Tooltip>
                                {isAdmin && (
                                    <Tooltip title={t('nav.rename')}>
                                        <IconButton
                                            aria-label={t('nav.rename')}
                                            onClick={openRename}
                                            size="small"
                                        >
                                            <EditOutlined aria-hidden />
                                        </IconButton>
                                    </Tooltip>
                                )}
                            </Stack>
                        )}
                    </Stack>
                </Stack>

                {roomState && (
                    <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                        useFlexGap
                    >
                        {isAdmin && <Chip label={`👑 ${t('nav.admin')}`} size="small" />}

                        {roomState.isLocked && (
                            <Tooltip title={t('nav.locked.hint')}>
                                <Chip
                                    icon={<LockOutlined aria-hidden />}
                                    label={t('nav.locked')}
                                    size="small"
                                />
                            </Tooltip>
                        )}

                        {/* A real button rather than a Chip with `role="button"`:
                            focus ring, disabled state and Enter/Space activation
                            are native, so no keyboard handler is needed. */}
                        <Tooltip title={t('nav.copy.hint')}>
                            <AppButton
                                aria-label={t('nav.copy.aria', {
                                    room: t('nav.room', { code: roomState.id }),
                                })}
                                onClick={handleCopyLink}
                                startIcon={<CopyOutlined aria-hidden />}
                                variant="text"
                            >
                                {t('nav.room', { code: roomState.id })}
                            </AppButton>
                        </Tooltip>

                        {spectatorHint && (
                            <Tooltip title={spectatorHint.label}>
                                <Stack
                                    direction="row"
                                    spacing={0.5}
                                    sx={{ alignItems: 'center' }}
                                    useFlexGap
                                >
                                    {spectatorHint.icon}
                                    <Switch
                                        checked={isSpectator}
                                        onChange={toggleSpectator}
                                        size="small"
                                        slotProps={{
                                            input: { 'aria-label': t('nav.spectator') },
                                        }}
                                    />
                                </Stack>
                            </Tooltip>
                        )}

                        {isAdmin && (
                            <Tooltip title={t('nav.settings')}>
                                <IconButton aria-label={t('nav.settings')} onClick={onOpenSettings}>
                                    <SettingOutlined aria-hidden />
                                </IconButton>
                            </Tooltip>
                        )}

                        {/* The connection banner in the content area is the
                            single live region for transport changes, so the
                            header does not announce the same outage twice. */}

                        <Tooltip title={t('nav.leave')}>
                            <IconButton
                                aria-label={t('nav.leave')}
                                color="error"
                                onClick={leaveRoom}
                            >
                                <LogoutOutlined aria-hidden />
                            </IconButton>
                        </Tooltip>
                    </Stack>
                )}

                <Stack
                    direction="row"
                    spacing={0.5}
                    sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                    useFlexGap
                >
                    <LanguageSwitcher />

                    <Tooltip title={colorModeToggle.label}>
                        <IconButton aria-label={colorModeToggle.label} onClick={onToggleColorMode}>
                            {colorModeToggle.icon}
                        </IconButton>
                    </Tooltip>
                </Stack>
            </Stack>

            <Dialog
                aria-labelledby="nav-rename-title"
                fullWidth
                maxWidth="xs"
                onClose={closeRename}
                open={isEditingTitle}
            >
                <DialogTitle id="nav-rename-title">{t('nav.rename.title')}</DialogTitle>
                <DialogContent>
                    <TextField
                        autoFocus
                        fullWidth
                        id="room-title-input"
                        label={t('nav.roomTitle')}
                        margin="dense"
                        onChange={(event) => setNewTitle(event.target.value)}
                        onKeyDown={submitRename}
                        slotProps={{ htmlInput: { maxLength: ROOM_TITLE_MAX_LENGTH } }}
                        value={newTitle}
                        variant="outlined"
                    />
                </DialogContent>
                <DialogActions>
                    <AppButton onClick={closeRename} variant="text">
                        {t('common.cancel')}
                    </AppButton>
                    <AppButton onClick={saveRename} variant="contained">
                        {t('common.save')}
                    </AppButton>
                </DialogActions>
            </Dialog>

            {snack && (
                <Snackbar
                    anchorOrigin={{ horizontal: 'center', vertical: 'top' }}
                    autoHideDuration={SNACK_DURATION}
                    onClose={closeSnack}
                    open
                >
                    <Alert onClose={closeSnack} severity={snack.severity}>
                        {snack.text}
                    </Alert>
                </Snackbar>
            )}
        </>
    );
};
