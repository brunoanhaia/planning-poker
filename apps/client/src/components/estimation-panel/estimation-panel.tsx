import {
    ClockCircleOutlined,
    EyeOutlined,
    PauseOutlined,
    PlayCircleOutlined,
    ReloadOutlined,
    ThunderboltOutlined,
    UndoOutlined,
} from '@ant-design/icons';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Story, TimerState } from '@planitpoker/shared';
import React, { useEffect, useRef, useState } from 'react';

import { useSocket } from '../../context/socket-context/use-socket';
import { Translate } from '../../i18n/i18n-context';
import { useTranslation } from '../../i18n/use-translation';
import { AppButton } from '../app-button/app-button';
import { CardDeck } from '../card-deck/card-deck';
import { ResultsPanel } from '../results-panel/results-panel';
import { SessionSummary } from '../session-summary/session-summary';

/** Countdown presets offered to the host, in seconds. */
const TIMER_PRESET_SECONDS = [30, 60, 120, 300] as const;

/** Remaining seconds below which the timer is flagged as about to expire. */
const TIMER_ENDING_THRESHOLD = 10;

/** Diameter of the countdown status dot, in pixels. */
const STATUS_DOT_SIZE = 8;

interface VoteActionsArgs {
    activeVoterCount: number;
    isAdmin: boolean;
    isEnded: boolean;
    onResetVotes: () => void;
    onRevealVotes: () => void;
    votedCount: number;
    votesRevealed: boolean;
}

interface TimerControlsArgs {
    isAdmin: boolean;
    isEnded: boolean;
    isRunning: boolean;
    onCloseMenu: () => void;
    onOpenMenu: (event: React.MouseEvent<HTMLElement>) => void;
    onPause: () => void;
    onReset: () => void;
    onStart: (duration: number) => void;
    t: Translate;
    timer: null | TimerState;
    timerMenuAnchor: HTMLElement | null;
}

interface VotingProgressArgs {
    activeVoterCount: number;
    isAdmin: boolean;
    isEnded: boolean;
    onResetVotes: () => void;
    onRevealVotes: () => void;
    progress: number;
    t: Translate;
    votedCount: number;
    votesRevealed: boolean;
}

/** `true` while the countdown is in its final seconds. */
const isTimerEnding = (timer: null | TimerState | undefined): boolean =>
    Boolean(timer && timer.remaining > 0 && timer.remaining <= TIMER_ENDING_THRESHOLD);

/** Formats the remaining time, or a placeholder when the timer is off. */
const formatTimerDisplay = (timer: null | TimerState | undefined, offLabel: string): string => {
    if (!timer) {
        return offLabel;
    }
    const minutes = Math.floor(timer.remaining / 60);
    const seconds = String(timer.remaining % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
};

/** Renders the countdown chip, marking the final seconds as running out. */
const renderTimerChip = (timer: null | TimerState, t: Translate): React.ReactNode => {
    const display = formatTimerDisplay(timer, t('estimation.timerOff'));
    const isRunning = timer?.isRunning === true;

    if (!isTimerEnding(timer) && !isRunning) {
        return <Chip icon={<ClockCircleOutlined aria-hidden />} label={display} size="small" />;
    }

    return (
        <Chip
            icon={<ClockCircleOutlined aria-hidden />}
            label={
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                    {/* The dot mirrors the previous status badge: semantic colour
                        for the state, the text for the value. */}
                    <Box
                        aria-hidden
                        sx={{
                            bgcolor: isTimerEnding(timer) ? 'error.main' : 'info.main',
                            borderRadius: '50%',
                            flexShrink: 0,
                            height: STATUS_DOT_SIZE,
                            width: STATUS_DOT_SIZE,
                        }}
                    />
                    <span>{display}</span>
                </Stack>
            }
            size="small"
        />
    );
};

/** Renders the host's countdown controls: start (with presets), pause and reset. */
const renderTimerControls = ({
    isAdmin,
    isEnded,
    isRunning,
    onCloseMenu,
    onOpenMenu,
    onPause,
    onReset,
    onStart,
    t,
    timer,
    timerMenuAnchor,
}: TimerControlsArgs): React.ReactNode => {
    if (!isAdmin || isEnded) {
        return null;
    }

    if (!timer) {
        return (
            <>
                <IconButton
                    aria-expanded={Boolean(timerMenuAnchor)}
                    aria-haspopup="menu"
                    aria-label={t('estimation.start')}
                    onClick={onOpenMenu}
                    size="small"
                >
                    <PlayCircleOutlined aria-hidden />
                </IconButton>
                <Menu
                    anchorEl={timerMenuAnchor}
                    onClose={onCloseMenu}
                    open={Boolean(timerMenuAnchor)}
                >
                    {TIMER_PRESET_SECONDS.map((seconds) => (
                        <MenuItem
                            key={seconds}
                            onClick={() => {
                                onStart(seconds);
                                onCloseMenu();
                            }}
                        >
                            {t(`estimation.preset.${seconds}` as const)}
                        </MenuItem>
                    ))}
                </Menu>
            </>
        );
    }

    return (
        <Stack direction="row" spacing={0.5}>
            <Tooltip title={isRunning ? t('estimation.pause') : t('estimation.start')}>
                <IconButton
                    aria-label={t('estimation.toggle')}
                    aria-pressed={isRunning}
                    onClick={isRunning ? onPause : () => onStart(timer.duration)}
                    size="small"
                >
                    {isRunning ? <PauseOutlined aria-hidden /> : <PlayCircleOutlined aria-hidden />}
                </IconButton>
            </Tooltip>
            <Tooltip title={t('estimation.resetTimer')}>
                <IconButton aria-label={t('estimation.resetTimer')} onClick={onReset} size="small">
                    <ReloadOutlined aria-hidden />
                </IconButton>
            </Tooltip>
        </Stack>
    );
};

/** Renders the reveal/reset/waiting affordance for the current voting state. */
const renderVoteActions = ({
    activeVoterCount,
    isAdmin,
    isEnded,
    onResetVotes,
    onRevealVotes,
    votedCount,
    votesRevealed,
    t,
}: VoteActionsArgs & { t: Translate }): React.ReactNode => {
    if (isEnded) {
        // The session is read-only: the ended banner already explains why no
        // further reveal or reset is offered.
        return null;
    }

    if (!votesRevealed) {
        if (!isAdmin) {
            return <Chip label={t('estimation.waiting')} size="small" />;
        }

        const allVoted = activeVoterCount > 0 && votedCount === activeVoterCount;

        return (
            <AppButton
                disabled={activeVoterCount === 0}
                fullWidthOnMobile
                onClick={onRevealVotes}
                startIcon={<EyeOutlined aria-hidden />}
                variant="contained"
            >
                {allVoted ? t('estimation.reveal.all') : t('estimation.reveal')}
            </AppButton>
        );
    }

    if (!isAdmin) {
        return null;
    }

    return (
        <AppButton
            fullWidthOnMobile
            onClick={onResetVotes}
            startIcon={<UndoOutlined aria-hidden />}
            variant="outlined"
        >
            {t('estimation.resetVotes')}
        </AppButton>
    );
};

/** Renders the current story and the round it is on. */
const renderStoryCard = (
    story: Story | undefined,
    roundNumber: number,
    t: Translate
): React.ReactNode => (
    <Card variant="outlined">
        <CardContent>
            <Stack spacing={1}>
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
                    <Typography color="text.secondary" variant="subtitle2">
                        {t('estimation.currentStory')}
                    </Typography>
                    {story && (
                        <Chip label={t('estimation.round', { round: roundNumber })} size="small" />
                    )}
                </Stack>
                <Typography component="h5" sx={{ fontWeight: 600 }} variant="h6">
                    {story?.title ?? t('estimation.noStory')}
                </Typography>
                {story?.description && (
                    <Typography color="text.secondary" component="p" variant="body2">
                        {story.description}
                    </Typography>
                )}
            </Stack>
        </CardContent>
    </Card>
);

/** Renders the closing banner, with the shortcut to the summary. */
const renderEndedBanner = (onOpenSummary: () => void, t: Translate): React.ReactNode => (
    <Alert
        action={
            <AppButton fullWidthOnMobile onClick={onOpenSummary} size="small" variant="outlined">
                {t('estimation.viewSummary')}
            </AppButton>
        }
        severity="success"
    >
        <Typography sx={{ fontWeight: 600 }}>{t('estimation.ended.title')}</Typography>
        <Typography variant="body2">{t('estimation.ended.desc')}</Typography>
    </Alert>
);

/** Renders the voting progress and the action the current role can take. */
const renderVotingProgress = ({
    activeVoterCount,
    isAdmin,
    isEnded,
    onResetVotes,
    onRevealVotes,
    progress,
    t,
    votedCount,
    votesRevealed,
}: VotingProgressArgs): React.ReactNode => (
    <Stack spacing={1}>
        <Stack
            direction="row"
            spacing={1}
            sx={{ flexWrap: 'wrap', justifyContent: 'space-between' }}
            useFlexGap
        >
            <Typography>{t('estimation.progress')}</Typography>
            <Typography color="text.secondary">
                {t('estimation.progress.count', {
                    percent: Math.round(progress),
                    total: activeVoterCount,
                    voted: votedCount,
                })}
            </Typography>
        </Stack>
        <LinearProgress
            aria-label={t('estimation.progress')}
            value={progress}
            variant="determinate"
        />
        <Stack direction="row" sx={{ flexWrap: 'wrap', justifyContent: 'flex-end' }} useFlexGap>
            {renderVoteActions({
                activeVoterCount,
                isAdmin,
                isEnded,
                onResetVotes,
                onRevealVotes,
                t,
                votedCount,
                votesRevealed,
            })}
        </Stack>
    </Stack>
);

/**
 * The centre panel: countdown, current story, deck and the reveal controls.
 *
 * Sections stack rather than overlay, and every action row wraps, so the panel
 * keeps its shape as the timer labels and vote counters grow. Each section is a
 * render helper so the component itself stays a readable composition.
 */
export const EstimationPanel: React.FC = () => {
    const { isAdmin, pauseTimer, resetTimer, resetVotes, revealVotes, roomState, startTimer } =
        useSocket();
    const { t } = useTranslation();

    const [isSummaryOpen, setIsSummaryOpen] = useState(false);
    const lastOpenedEndRef = useRef<null | number>(null);
    const [timerMenuAnchor, setTimerMenuAnchor] = useState<HTMLElement | null>(null);

    // The summary opens once per session end: a second render of the same ended
    // room must not reopen a dialog the facilitator has already dismissed.
    useEffect(() => {
        const endedAt = roomState?.endedAt ?? null;
        if (endedAt !== null && lastOpenedEndRef.current !== endedAt) {
            lastOpenedEndRef.current = endedAt;
            setIsSummaryOpen(true);
        }
    }, [roomState?.endedAt]);

    if (!roomState) {
        return null;
    }

    const currentStory = roomState.stories[roomState.currentStoryIndex ?? 0];
    // Offline voters sit outside both sides of the ratio: their recorded card
    // still appears in the revealed round, but a closed laptop must not keep the
    // round open or make the progress bar disagree with the roster.
    const activeVoters = (roomState.participants ?? []).filter((p) => !p.isSpectator && p.isOnline);
    const votedCount = activeVoters.filter((p) => p.hasVoted).length;
    const votingProgress = activeVoters.length > 0 ? (votedCount / activeVoters.length) * 100 : 0;
    const roundNumber = (currentStory?.rounds.length ?? 0) + Number(!roomState.votesRevealed);

    const closeTimerMenu = (): void => setTimerMenuAnchor(null);
    const openTimerMenu = (event: React.MouseEvent<HTMLElement>): void =>
        setTimerMenuAnchor(event.currentTarget);

    return (
        <>
            <Card sx={{ height: '100%' }}>
                <CardContent>
                    <Stack spacing={2}>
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
                            <Typography component="h4" sx={{ m: 0 }} variant="h6">
                                {t('estimation.title')}
                            </Typography>

                            <Stack
                                direction="row"
                                spacing={1}
                                sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                                useFlexGap
                            >
                                {renderTimerChip(roomState.timer, t)}
                                {renderTimerControls({
                                    isAdmin,
                                    isEnded: roomState.isEnded,
                                    isRunning: roomState.timer?.isRunning === true,
                                    onCloseMenu: closeTimerMenu,
                                    onOpenMenu: openTimerMenu,
                                    onPause: pauseTimer,
                                    onReset: resetTimer,
                                    onStart: startTimer,
                                    t,
                                    timer: roomState.timer,
                                    timerMenuAnchor,
                                })}
                                {roomState.autoReveal && (
                                    <Tooltip title={t('estimation.autoReveal.hint')}>
                                        <Chip
                                            icon={<ThunderboltOutlined aria-hidden />}
                                            label={t('estimation.autoReveal')}
                                            size="small"
                                        />
                                    </Tooltip>
                                )}
                            </Stack>
                        </Stack>

                        {roomState.isEnded && renderEndedBanner(() => setIsSummaryOpen(true), t)}

                        {renderStoryCard(currentStory, roundNumber, t)}

                        {roomState.votesRevealed && <ResultsPanel />}
                        {!roomState.votesRevealed && currentStory && <CardDeck />}

                        {renderVotingProgress({
                            activeVoterCount: activeVoters.length,
                            isAdmin,
                            isEnded: roomState.isEnded,
                            onResetVotes: resetVotes,
                            onRevealVotes: revealVotes,
                            progress: votingProgress,
                            t,
                            votedCount,
                            votesRevealed: roomState.votesRevealed,
                        })}
                    </Stack>
                </CardContent>
            </Card>

            <SessionSummary onClose={() => setIsSummaryOpen(false)} open={isSummaryOpen} />
        </>
    );
};
