import { CloseOutlined, EditOutlined, SaveOutlined } from '@ant-design/icons';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import React, { useState } from 'react';

import { useSocket } from '../../context/socket-context/use-socket';
import { useTranslation } from '../../i18n/use-translation';
import { AppButton } from '../app-button/app-button';
import { DeckChipPicker } from '../deck-chip-picker/deck-chip-picker';
import { useEstimationStats } from './results-panel.hooks';

/** Distinguishes a numeric estimate from a symbolic one such as "XL" or "?". */
const toFinalEstimate = (value: number | string): number | string => {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? value : parsed;
};

/** Diameter of the consensus dot, in pixels. */
const CONSENSUS_DOT_SIZE = 8;

/** How long the snackbar stays visible, in milliseconds. */
const SNACK_DURATION = 4000;

/** A message shown in the local snackbar. */
interface SnackMessage {
    severity: 'success';
    text: string;
}

/** Renders the consensus as a token-coloured dot plus its label. */
const renderConsensusBadge = (label: string): React.ReactNode => (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
        <Box
            sx={{
                bgcolor: 'success.main',
                borderRadius: '50%',
                flex: '0 0 auto',
                height: CONSENSUS_DOT_SIZE,
                width: CONSENSUS_DOT_SIZE,
            }}
        />
        <Typography variant="body2">{label}</Typography>
    </Stack>
);

/**
 * Revealed votes for the active story, with the actions the host can take next.
 *
 * The statistic grid uses real grid columns so the figures never overlap when
 * the panel narrows.
 */
export const ResultsPanel: React.FC = () => {
    const { isAdmin, roomState, setCurrentStory, updateStoryEstimate } = useSocket();
    const { t } = useTranslation();

    const [isManualEditOpen, setIsManualEditOpen] = useState(false);
    const [manualScore, setManualScore] = useState('');
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [pendingEstimate, setPendingEstimate] = useState<number | string | undefined>(undefined);
    const [snack, setSnack] = useState<null | SnackMessage>(null);

    const {
        averageText,
        consensusPercentage,
        deviationText,
        hasNumeric,
        isFullConsensus,
        medianText,
        modeVote,
        outliers,
        totalVotes,
        voteCounts,
    } = useEstimationStats(roomState);

    const currentStory = roomState?.stories[roomState.currentStoryIndex ?? 0];
    const roundNumber = currentStory?.rounds.length ?? 0;
    const finalEstimate = currentStory?.finalEstimate ?? null;
    const isFinalized = currentStory?.status === 'completed' && finalEstimate !== null;

    if (!roomState?.votesRevealed) {
        return null;
    }

    if (totalVotes === 0) {
        return (
            <Card>
                <CardContent>
                    <Typography color="text.secondary">{t('results.noVotes')}</Typography>
                </CardContent>
            </Card>
        );
    }

    // `averageText` is rounded for display; the stored estimate must stay the
    // number the server validates, not the formatted string.
    const suggestedEstimate = hasNumeric ? Number(averageText) : (modeVote ?? '-');

    // A session can end while a dialog is open; the trigger and the confirmation
    // are both gated so the server's refusal never becomes a false success.
    const promptSaveEstimate = (customEstimate?: number | string) => {
        if (roomState.isEnded) {
            return;
        }
        setPendingEstimate(customEstimate);
        setIsConfirmOpen(true);
    };

    const confirmSaveEstimate = () => {
        if (!currentStory || !isAdmin || roomState.isEnded) {
            return;
        }

        const finalEstimate =
            pendingEstimate === undefined || pendingEstimate === ''
                ? suggestedEstimate
                : toFinalEstimate(pendingEstimate);

        updateStoryEstimate(currentStory.id, finalEstimate);

        const nextIndex = roomState.currentStoryIndex + 1;
        if (nextIndex < roomState.stories.length) {
            setCurrentStory(nextIndex);
        } else {
            setSnack({ severity: 'success', text: t('results.allEstimated') });
        }

        setIsConfirmOpen(false);
        setIsManualEditOpen(false);
    };

    const resetManualScore = () => {
        if (currentStory && !roomState.isEnded) {
            updateStoryEstimate(currentStory.id, null);
        }
        setIsManualEditOpen(false);
    };

    // Each figure is rendered verbatim: a formatter would split `5.0` into
    // integer and decimal parts and group thousands, which is wrong for poker
    // estimates.
    const statistics = [
        { label: t('results.average'), value: averageText },
        { label: t('results.median'), value: medianText },
        { label: t('results.stdev'), value: deviationText },
        { label: t('results.consensus'), value: `${consensusPercentage}%` },
        { label: t('results.topVote'), value: String(modeVote ?? '-') },
        { label: t('results.voters'), value: String(totalVotes) },
    ];

    return (
        <>
            <Card className="results-panel">
                <CardHeader
                    action={
                        <Stack
                            direction="row"
                            spacing={1}
                            sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                            useFlexGap
                        >
                            {roundNumber > 0 && (
                                <Chip
                                    label={t('estimation.round', { round: roundNumber })}
                                    size="small"
                                />
                            )}
                            {isFullConsensus && renderConsensusBadge(t('results.consensus.full'))}
                        </Stack>
                    }
                    slotProps={{ title: { sx: { fontWeight: 600 }, variant: 'h6' } }}
                    title={t('results.title')}
                />
                <CardContent>
                    <Stack spacing={2}>
                        {isFinalized ? (
                            <Stack
                                direction="row"
                                spacing={1}
                                sx={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}
                                useFlexGap
                            >
                                <Chip
                                    color="success"
                                    label={t('results.finalScore', { value: finalEstimate })}
                                    size="small"
                                />
                            </Stack>
                        ) : (
                            // A closed session is read-only: the accepted score is
                            // final, so neither a manual override nor a new accept
                            // would be applied by the server.
                            isAdmin &&
                            !roomState.isEnded && (
                                <Stack
                                    direction="row"
                                    spacing={1}
                                    sx={{ flexWrap: 'wrap', justifyContent: 'flex-end' }}
                                    useFlexGap
                                >
                                    <AppButton
                                        fullWidthOnMobile
                                        onClick={() => {
                                            setManualScore(String(suggestedEstimate));
                                            setIsManualEditOpen(true);
                                        }}
                                        startIcon={<EditOutlined aria-hidden />}
                                        variant="outlined"
                                    >
                                        {t('results.customScore')}
                                    </AppButton>
                                    <AppButton
                                        fullWidthOnMobile
                                        onClick={() => promptSaveEstimate()}
                                        startIcon={<SaveOutlined aria-hidden />}
                                        variant="contained"
                                    >
                                        {t('results.accept', {
                                            strategy: hasNumeric
                                                ? t('results.accept.average')
                                                : t('results.accept.mode'),
                                            value: suggestedEstimate,
                                        })}
                                    </AppButton>
                                </Stack>
                            )
                        )}

                        <Grid container spacing={2}>
                            {statistics.map(({ label, value }) => (
                                <Grid
                                    aria-label={label}
                                    key={label}
                                    role="group"
                                    size={{ lg: 2, md: 4, xs: 6 }}
                                >
                                    <Stack spacing={0.25}>
                                        <Typography color="text.secondary" variant="body2">
                                            {label}
                                        </Typography>
                                        <Typography variant="h5">{value}</Typography>
                                    </Stack>
                                </Grid>
                            ))}
                        </Grid>

                        <Stack spacing={1}>
                            <Stack
                                direction="row"
                                spacing={1}
                                sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                                useFlexGap
                            >
                                <Typography sx={{ fontWeight: 600 }}>
                                    {t('results.outliers')}
                                </Typography>
                                <Tooltip title={t('results.outliers.hint')}>
                                    <Typography color="text.secondary">
                                        {t('results.outliers.range')}
                                    </Typography>
                                </Tooltip>
                            </Stack>
                            {outliers.length === 0 ? (
                                <Typography color="text.secondary">
                                    {t('results.outliers.none')}
                                </Typography>
                            ) : (
                                <Stack
                                    direction="row"
                                    spacing={0.5}
                                    sx={{ flexWrap: 'wrap' }}
                                    useFlexGap
                                >
                                    {outliers.map((outlier) => (
                                        <Chip
                                            key={`${outlier.name}-${outlier.vote}`}
                                            label={`${outlier.name}: ${outlier.vote}`}
                                            size="small"
                                        />
                                    ))}
                                </Stack>
                            )}
                        </Stack>

                        <Typography component="h6" sx={{ fontWeight: 600 }} variant="subtitle1">
                            {t('results.distribution')}
                        </Typography>

                        <Stack spacing={1}>
                            {Object.entries(voteCounts).map(([vote, count]) => {
                                const percent = Math.round((count / totalVotes) * 100);

                                return (
                                    <Stack
                                        direction="row"
                                        key={vote}
                                        spacing={1}
                                        sx={{ alignItems: 'center' }}
                                    >
                                        <Box sx={{ flex: '0 0 auto', minWidth: 64 }}>
                                            <Chip label={vote} size="small" />
                                        </Box>
                                        <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
                                            <Stack
                                                direction="row"
                                                spacing={1}
                                                sx={{
                                                    flexWrap: 'wrap',
                                                    justifyContent: 'space-between',
                                                }}
                                                useFlexGap
                                            >
                                                <Typography variant="body2">
                                                    {t('results.votes', { count })}
                                                </Typography>
                                                <Typography color="text.secondary" variant="body2">
                                                    {`${percent}%`}
                                                </Typography>
                                            </Stack>
                                            <LinearProgress
                                                aria-label={t('results.share.aria', {
                                                    vote,
                                                })}
                                                value={percent}
                                                variant="determinate"
                                            />
                                        </Stack>
                                    </Stack>
                                );
                            })}
                        </Stack>
                    </Stack>
                </CardContent>
            </Card>

            <Dialog
                aria-labelledby="results-manual-score-title"
                fullWidth
                maxWidth="sm"
                onClose={() => setIsManualEditOpen(false)}
                open={isManualEditOpen && !roomState.isEnded}
            >
                <DialogTitle
                    id="results-manual-score-title"
                    sx={{
                        alignItems: 'center',
                        display: 'flex',
                        gap: 1,
                        justifyContent: 'space-between',
                    }}
                >
                    {t('results.custom.title')}
                    <IconButton
                        aria-label={t('common.close')}
                        onClick={() => setIsManualEditOpen(false)}
                        size="small"
                    >
                        <CloseOutlined aria-hidden />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Stack spacing={1.5}>
                        <Typography color="text.secondary">
                            {t('results.custom.body', { title: currentStory?.title ?? '' })}
                        </Typography>

                        <Stack spacing={0.5}>
                            <label htmlFor="results-custom-score">
                                {t('results.custom.label')}
                            </label>
                            <TextField
                                fullWidth
                                id="results-custom-score"
                                onChange={(event) => setManualScore(event.target.value)}
                                placeholder={t('results.custom.placeholder')}
                                size="small"
                                value={manualScore}
                            />
                        </Stack>

                        <DeckChipPicker
                            activeValue={manualScore}
                            deck={roomState.activeDeck}
                            onSelect={(value) => setManualScore(String(value))}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    <AppButton color="error" onClick={resetManualScore} variant="outlined">
                        {t('results.resetScore')}
                    </AppButton>
                    <Stack direction="row" spacing={1}>
                        <AppButton onClick={() => setIsManualEditOpen(false)} variant="outlined">
                            {t('common.cancel')}
                        </AppButton>
                        <AppButton
                            disabled={!manualScore.trim()}
                            onClick={() => promptSaveEstimate(manualScore.trim())}
                            variant="contained"
                        >
                            {t('results.saveNext')}
                        </AppButton>
                    </Stack>
                </DialogActions>
            </Dialog>

            <Dialog
                aria-labelledby="results-confirm-title"
                maxWidth="xs"
                onClose={() => setIsConfirmOpen(false)}
                open={isConfirmOpen && !roomState.isEnded}
            >
                <DialogTitle
                    id="results-confirm-title"
                    sx={{
                        alignItems: 'center',
                        display: 'flex',
                        gap: 1,
                        justifyContent: 'space-between',
                    }}
                >
                    {t('results.confirm.title')}
                    <IconButton
                        aria-label={t('common.close')}
                        onClick={() => setIsConfirmOpen(false)}
                        size="small"
                    >
                        <CloseOutlined aria-hidden />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Typography>{t('results.confirm.body')}</Typography>
                </DialogContent>
                <DialogActions>
                    <AppButton onClick={() => setIsConfirmOpen(false)} variant="outlined">
                        {t('common.cancel')}
                    </AppButton>
                    <AppButton onClick={confirmSaveEstimate} variant="contained">
                        {t('results.confirm.ok')}
                    </AppButton>
                </DialogActions>
            </Dialog>

            {snack && (
                <Snackbar
                    anchorOrigin={{ horizontal: 'center', vertical: 'top' }}
                    autoHideDuration={SNACK_DURATION}
                    onClose={() => setSnack(null)}
                    open
                >
                    <Alert onClose={() => setSnack(null)} severity={snack.severity}>
                        {snack.text}
                    </Alert>
                </Snackbar>
            )}
        </>
    );
};
