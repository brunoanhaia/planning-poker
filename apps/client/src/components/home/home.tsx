import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { AVATAR_COLORS, AVATARS, DeckType } from '@planitpoker/shared';
import React, { useEffect, useRef, useState } from 'react';

import { useSocket } from '../../context/socket-context/use-socket';
import { useTranslation } from '../../i18n/use-translation';
import { readActiveRoom } from '../../utils/active-room';
import { CreateSessionForm } from '../create-session-form/create-session-form';
import { DeckPreview } from '../deck-preview/deck-preview';
import { JoinSessionForm } from '../join-session-form/join-session-form';
import { ParticipantProfile } from '../participant-profile/participant-profile';
import { ProfileSummary } from '../profile-summary/profile-summary';
import { SessionSwitchModal } from '../session-switch-modal/session-switch-modal';
import { useIsNarrowLobby } from './home.hooks';

/** Keys used to remember the participant profile between visits. */
const NAME_STORAGE_KEY = 'planit_name';
const AVATAR_STORAGE_KEY = 'planit_avatar';
const COLOR_STORAGE_KEY = 'planit_color';

/** Exact length of a room code, and therefore of the join deep link. */
const ROOM_CODE_LENGTH = 8;

/** Cards the landing page shows beside its copy; the full deck stays in the form. */
const SHOWCASE_CARDS = [3, 5, 8, 13, '?', '☕'] as const;

/** The three-step flow beside the form, shown from `lg` upwards. */
const HOW_IT_WORKS = ['home.how.one', 'home.how.two', 'home.how.three'] as const;

/** Diameter of the numbered step marker, matching the previous 24 px badge. */
const STEP_MARKER_SIZE = 24;

/** Reads the remembered display name; an empty string means a first visit. */
const readStoredName = (): string => localStorage.getItem(NAME_STORAGE_KEY) || '';

/** Reads the room code from a `#ABC123` deep link, when one is present. */
const readRoomCodeFromHash = (): string => {
    const hash = window.location.hash.replace('#', '').toUpperCase();
    return hash.length === ROOM_CODE_LENGTH ? hash : '';
};

/**
 * The signed-out landing screen.
 *
 * A single column that stays readable from 320px upwards: the profile picker is
 * shared by both flows, and only the second step changes with the active tab.
 */
export const Home: React.FC = () => {
    const { createRoom, joinRoom, error, clearError, pendingEntry, storedRoomStatus } = useSocket();
    const { t } = useTranslation();
    const theme = useTheme();
    const isNarrow = useIsNarrowLobby();

    const roomCodeFromHash = readRoomCodeFromHash();
    const [activeTab, setActiveTab] = useState(roomCodeFromHash ? 'join' : 'create');
    const [displayName, setDisplayName] = useState(
        () => localStorage.getItem(NAME_STORAGE_KEY) || ''
    );
    const [isProfileExpanded, setIsProfileExpanded] = useState(
        () => readStoredName().trim().length === 0
    );
    const focusTargetRef = useRef<null | 'edit' | 'name'>(null);

    /**
     * Restores focus across the summary/picker replacement: the control that
     * was clicked disappears, so focus would otherwise fall back to the body.
     */
    useEffect(() => {
        const target = focusTargetRef.current;
        if (target === null) {
            return;
        }

        focusTargetRef.current = null;
        document
            .getElementById(target === 'name' ? 'profile-display-name' : 'profile-edit')
            ?.focus();
    }, [isProfileExpanded]);
    const [avatar, setAvatar] = useState(
        () => localStorage.getItem(AVATAR_STORAGE_KEY) || AVATARS[0]
    );
    const [color, setColor] = useState(
        () => localStorage.getItem(COLOR_STORAGE_KEY) || AVATAR_COLORS[0]
    );

    const [pendingSwitch, setPendingSwitch] = useState<null | {
        activeRoomId: string;
        run: () => void;
    }>(null);

    const hasDisplayName = displayName.trim().length > 0;
    const isCheckingStoredRoom = storedRoomStatus === 'checking';

    /** Compact heading shared by the two numbered lobby steps. */
    const stepTitleSx = {
        fontSize: theme.typography.subtitle1.fontSize,
        fontWeight: 600,
        lineHeight: theme.typography.h6.lineHeight,
        marginBlock: 0,
    };

    /** The hero title drops one type step on a phone, as the Ant Design heading did. */
    const heroTitleSx = isNarrow
        ? {
              fontSize: theme.typography.h5.fontSize,
              lineHeight: theme.typography.h5.lineHeight,
          }
        : undefined;

    const persistProfile = () => {
        localStorage.setItem(NAME_STORAGE_KEY, displayName);
        localStorage.setItem(AVATAR_STORAGE_KEY, avatar);
        localStorage.setItem(COLOR_STORAGE_KEY, color);
    };

    /**
     * Runs the requested action unless this browser is already in a different
     * room, in which case the switch confirmation is opened first. The stored
     * room is read here rather than during render so a session opened in
     * another tab is seen at the moment of the click.
     */
    const guard = (targetRoomId: string, run: () => void) => {
        const activeRoomId = readActiveRoom();

        if (!activeRoomId || activeRoomId === targetRoomId) {
            run();
            return;
        }

        setPendingSwitch({ activeRoomId, run });
    };

    const handleCreate = (title: string, deckType: DeckType, customDeck?: (number | string)[]) => {
        if (!hasDisplayName || isCheckingStoredRoom) {
            return;
        }
        persistProfile();
        guard('', () => {
            createRoom(displayName.trim(), avatar, color, title || undefined, deckType, customDeck);
        });
    };

    const handleJoin = (roomCode: string) => {
        if (!hasDisplayName || isCheckingStoredRoom) {
            return;
        }
        persistProfile();
        guard(roomCode, () => joinRoom(roomCode, displayName.trim(), avatar, color));
    };

    /** Continues with the action that was pending when the modal opened. */
    const handleProceed = () => {
        pendingSwitch?.run();
        setPendingSwitch(null);
    };

    /** Opens the room this browser is still bound to, instead of the requested one. */
    const handleRejoin = () => {
        if (pendingSwitch) {
            joinRoom(pendingSwitch.activeRoomId, displayName.trim(), avatar, color);
        }
        setPendingSwitch(null);
    };

    const handleTabChange = (_event: React.SyntheticEvent, value: string) => {
        setActiveTab(value);
    };

    return (
        <>
            <Grid
                container
                spacing={isNarrow ? 2 : 4}
                sx={{ alignItems: 'center', justifyContent: 'center' }}
            >
                <Grid size={{ lg: 6, xl: 5, xs: 12 }}>
                    <Stack spacing={3}>
                        <Stack spacing={1}>
                            <Typography component="h1" sx={heroTitleSx} variant="h4">
                                {t('app.title')}
                            </Typography>
                            <Typography color="text.secondary">{t('app.subtitle')}</Typography>
                        </Stack>

                        {/* An illustration of the product, not a control: it is
                            hidden below lg so the form stays close to the hero on
                            a phone. */}
                        <Box sx={{ display: { lg: 'block', xs: 'none' } }}>
                            <Stack spacing={3}>
                                <Stack spacing={1.5}>
                                    <Typography color="text.secondary" variant="body2">
                                        {t('deck.aria.cards')}
                                    </Typography>
                                    <DeckPreview values={SHOWCASE_CARDS} variant="large" />
                                </Stack>

                                <Stack spacing={1.5}>
                                    <Typography sx={{ fontWeight: 600 }}>
                                        {t('home.how.title')}
                                    </Typography>
                                    {HOW_IT_WORKS.map((key, index) => (
                                        <Stack
                                            direction="row"
                                            key={key}
                                            spacing={1}
                                            sx={{ alignItems: 'flex-start' }}
                                        >
                                            <Avatar
                                                aria-hidden
                                                sx={{
                                                    bgcolor: 'primary.main',
                                                    color: 'primary.contrastText',
                                                    flex: '0 0 auto',
                                                    fontSize: theme.typography.caption.fontSize,
                                                    height: STEP_MARKER_SIZE,
                                                    width: STEP_MARKER_SIZE,
                                                }}
                                            >
                                                {index + 1}
                                            </Avatar>
                                            <Typography>{t(key)}</Typography>
                                        </Stack>
                                    ))}
                                </Stack>
                            </Stack>
                        </Box>
                    </Stack>
                </Grid>

                <Grid size={{ lg: 6, md: 8, sm: 10, xl: 5, xs: 12 }}>
                    <Stack spacing={2}>
                        {error && (
                            <Alert onClose={clearError} severity="error">
                                {error}
                            </Alert>
                        )}

                        <Card>
                            <CardContent sx={{ p: isNarrow ? 2 : 3 }}>
                                <Stack spacing={isNarrow ? 1.5 : 2}>
                                    {/* Level 2 keeps the outline descending under the page h1
                                    (Lighthouse heading-order); the size stays the compact
                                    heading-5 token so the step label is unchanged. */}
                                    <Typography component="h2" sx={stepTitleSx} variant="h5">
                                        {t('home.profile')}
                                    </Typography>

                                    {isProfileExpanded ? (
                                        <ParticipantProfile
                                            avatar={avatar}
                                            color={color}
                                            displayName={displayName}
                                            onAvatarChange={setAvatar}
                                            onColorChange={setColor}
                                            onDisplayNameChange={setDisplayName}
                                            onDone={() => {
                                                focusTargetRef.current = 'edit';
                                                setIsProfileExpanded(false);
                                            }}
                                        />
                                    ) : (
                                        <ProfileSummary
                                            avatar={avatar}
                                            color={color}
                                            displayName={displayName}
                                            onEdit={() => {
                                                focusTargetRef.current = 'name';
                                                setIsProfileExpanded(true);
                                            }}
                                        />
                                    )}

                                    <Stack spacing={0.5}>
                                        <Typography component="h2" sx={stepTitleSx} variant="h5">
                                            {t('home.entry')}
                                        </Typography>
                                        {/* The live region is always mounted so the message
                                        that appears after the first render is announced;
                                        an empty region occupies no visual space. */}
                                        <Typography
                                            aria-live="polite"
                                            color="text.secondary"
                                            role="status"
                                        >
                                            {isCheckingStoredRoom ? t('home.entry.checking') : ''}
                                        </Typography>
                                    </Stack>

                                    <Tabs onChange={handleTabChange} value={activeTab}>
                                        <Tab
                                            aria-controls="lobby-tabpanel-create"
                                            id="lobby-tab-create"
                                            label={t('home.tab.create')}
                                            value="create"
                                        />
                                        <Tab
                                            aria-controls="lobby-tabpanel-join"
                                            id="lobby-tab-join"
                                            label={t('home.tab.join')}
                                            value="join"
                                        />
                                    </Tabs>

                                    {/* Both panels stay mounted, as they did under Ant
                                        Design tabs: switching away must not discard what
                                        either form had already collected. */}
                                    <Box
                                        aria-labelledby="lobby-tab-create"
                                        hidden={activeTab !== 'create'}
                                        id="lobby-tabpanel-create"
                                        role="tabpanel"
                                    >
                                        <CreateSessionForm
                                            disabled={!hasDisplayName}
                                            loading={
                                                isCheckingStoredRoom || pendingEntry === 'create'
                                            }
                                            onSubmit={handleCreate}
                                        />
                                    </Box>

                                    <Box
                                        aria-labelledby="lobby-tab-join"
                                        hidden={activeTab !== 'join'}
                                        id="lobby-tabpanel-join"
                                        role="tabpanel"
                                    >
                                        <JoinSessionForm
                                            initialRoomCode={roomCodeFromHash}
                                            loading={
                                                isCheckingStoredRoom || pendingEntry === 'join'
                                            }
                                            onSubmit={handleJoin}
                                        />
                                    </Box>
                                </Stack>
                            </CardContent>
                        </Card>
                    </Stack>
                </Grid>
            </Grid>
            <SessionSwitchModal
                activeRoomId={pendingSwitch?.activeRoomId ?? ''}
                onDismiss={() => {
                    setPendingSwitch(null);
                }}
                onProceed={handleProceed}
                onRejoin={handleRejoin}
                open={pendingSwitch !== null}
            />
        </>
    );
};
