import {
    Alert,
    Box,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Grid,
    Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import React, { useState } from 'react';

import { useSocket } from '../../context/socket-context/use-socket';
import { useTranslation } from '../../i18n/use-translation';
import { ColorMode } from '../../theme/theme';
import { AppButton } from '../app-button/app-button';
import { ConnectionBanner } from '../connection-banner/connection-banner';
import { EstimationPanel } from '../estimation-panel/estimation-panel';
import { Home } from '../home/home';
import { Navbar } from '../navbar/navbar';
import { ParticipantsPanel } from '../participants-panel/participants-panel';
import { RoomSettingsModal } from '../room-settings-modal/room-settings-modal';
import { RoomSetup } from '../room-setup/room-setup';
import { StoryBacklog } from '../story-backlog/story-backlog';
import { useRoomUrl } from './main-content.hooks';

/** Horizontal rhythm between the room panels, in MUI spacing units. */
const PANEL_GUTTER = 2;

/** Width of the session notice dialog, in MUI spacing units (60 × 8px = 480px). */
const NOTICE_DIALOG_WIDTH = 60;

export interface MainContentProps {
    /** Currently rendered colour scheme. */
    colorMode: ColorMode;
    /** Flips the application between the light and dark design tokens. */
    onToggleColorMode: () => void;
}

/**
 * The signed-in shell.
 *
 * Owns the vertical rhythm of the room and the two overlays that are not tied to
 * a single panel: the admin settings modal and the "removed from session" notice.
 */
export const MainContent: React.FC<MainContentProps> = ({ colorMode, onToggleColorMode }) => {
    const { clearError, clearKickedMessage, error, isConnected, kickedMessage, roomState } =
        useSocket();
    const { t } = useTranslation();
    const theme = useTheme();
    const [settingsOpen, setSettingsOpen] = useState(false);

    // The address bar mirrors the room while it is on screen.
    useRoomUrl(roomState?.id ?? null);

    const closeSettings = () => setSettingsOpen(false);

    const renderContent = () => {
        if (!roomState) {
            return <Home />;
        }
        if (!roomState.isEnded && roomState.stories.length === 0) {
            return (
                <Grid container spacing={PANEL_GUTTER}>
                    <Grid size={{ lg: 9, xs: 12 }}>
                        <RoomSetup />
                    </Grid>
                    <Grid size={{ lg: 3, xs: 12 }}>
                        <ParticipantsPanel />
                    </Grid>
                </Grid>
            );
        }
        return (
            <Grid container spacing={PANEL_GUTTER}>
                <Grid size={{ lg: 3, xs: 12 }}>
                    <ParticipantsPanel />
                </Grid>
                <Grid size={{ lg: 6, xs: 12 }}>
                    <EstimationPanel />
                </Grid>
                <Grid size={{ lg: 3, xs: 12 }}>
                    <StoryBacklog />
                </Grid>
            </Grid>
        );
    };

    return (
        <Box sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
            <Navbar
                colorMode={colorMode}
                onOpenSettings={() => setSettingsOpen(true)}
                onToggleColorMode={onToggleColorMode}
            />

            {/*
             * The padding lives on the content block, inside the grid, so the outer
             * edge of the first and last column lines up with the header above.
             */}
            <Box component="main" sx={{ p: PANEL_GUTTER }}>
                <ConnectionBanner />

                {roomState && isConnected && error && (
                    // Server rejections (a rate limit, a stale vote) used to be
                    // rendered only on the lobby, leaving an error invisible to
                    // anyone already inside a room. While the transport is down
                    // the navbar announces the outage instead, so the same string
                    // is not shown twice.
                    <Alert
                        closeText={t('common.close')}
                        onClose={clearError}
                        severity="error"
                        sx={{ mb: PANEL_GUTTER }}
                    >
                        {error}
                    </Alert>
                )}

                {renderContent()}
            </Box>

            {roomState && <RoomSettingsModal onClose={closeSettings} open={settingsOpen} />}

            <Dialog
                aria-labelledby="notice-title"
                onClose={clearKickedMessage}
                open={Boolean(kickedMessage)}
                slotProps={{ paper: { sx: { width: theme.spacing(NOTICE_DIALOG_WIDTH) } } }}
            >
                <DialogTitle id="notice-title">{t('notice.title')}</DialogTitle>
                <DialogContent>
                    <Typography component="p" variant="body1">
                        {kickedMessage}
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <AppButton onClick={clearKickedMessage} variant="contained">
                        {t('notice.ok')}
                    </AppButton>
                </DialogActions>
            </Dialog>
        </Box>
    );
};
