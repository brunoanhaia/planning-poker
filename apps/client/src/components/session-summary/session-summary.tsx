import { CloseOutlined, DownloadOutlined, DownOutlined } from '@ant-design/icons';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import React from 'react';

import { useSocket } from '../../context/socket-context/use-socket';
import { useTranslation } from '../../i18n/use-translation';
import { buildSessionSummary } from '../../utils/estimation-stats';
import { AppButton } from '../app-button/app-button';
import { StoryBreakdown } from '../story-breakdown/story-breakdown';
import {
    buildSessionSummaryCsvFilename,
    buildSummaryCsv,
    formatDuration,
} from './session-summary.utils';

export interface SessionSummaryProps {
    /** Closes the summary overlay. */
    onClose: () => void;
    /** Whether the summary is visible. */
    open: boolean;
}

/** Triggers a client-side download of the summary CSV. */
const downloadSummaryCsv = (roomTitle: string, csv: string): void => {
    const link = document.createElement('a');
    link.setAttribute('href', `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`);
    link.setAttribute('download', buildSessionSummaryCsvFilename(roomTitle));
    document.body.appendChild(link);
    link.click();
    link.remove();
};

/** Renders one aggregate as its label stacked above the value. */
const renderStatistic = (label: string, value: string): React.ReactNode => (
    <Stack aria-label={label} role="group" spacing={0.5}>
        <Typography color="text.secondary" variant="body2">
            {label}
        </Typography>
        <Typography component="p" sx={{ fontWeight: 600 }} variant="h6">
            {value}
        </Typography>
    </Stack>
);

/**
 * End-of-session summary: totals, the full breakdown of every story and the
 * CSV export of what was revealed.
 *
 * Reads the room state the server already broadcast, so the overlay keeps
 * working after the socket drops and never asks the server for the votes a
 * second time.
 */
export const SessionSummary: React.FC<SessionSummaryProps> = ({ onClose, open }) => {
    const { roomState } = useSocket();
    const { t } = useTranslation();

    // The room keeps broadcasting while the dialog is closed (the countdown ticks
    // every second), so the aggregate is only built when it can be seen.
    if (!roomState || !open) {
        return null;
    }

    const summary = buildSessionSummary(roomState);
    const totalRounds = summary.stories.reduce((total, story) => total + story.rounds.length, 0);
    const unestimated = summary.stories.length - summary.estimatedStories;

    return (
        <Dialog
            aria-labelledby="summary-title"
            fullWidth
            maxWidth="md"
            onClose={onClose}
            open={open}
        >
            <DialogTitle
                id="summary-title"
                sx={{
                    alignItems: 'center',
                    display: 'flex',
                    gap: 1,
                    justifyContent: 'space-between',
                }}
            >
                {t('summary.title')}
                <IconButton aria-label={t('common.close')} onClick={onClose} size="small">
                    <CloseOutlined aria-hidden />
                </IconButton>
            </DialogTitle>
            <DialogContent>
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
                        <Typography color="text.secondary">
                            {t('summary.subtitle', { title: roomState.title })}
                        </Typography>
                        <Tooltip title={t('backlog.export')}>
                            <AppButton
                                aria-label={t('backlog.export.aria')}
                                fullWidthOnMobile
                                onClick={() =>
                                    downloadSummaryCsv(roomState.title, buildSummaryCsv(summary))
                                }
                                startIcon={<DownloadOutlined aria-hidden />}
                                variant="outlined"
                            >
                                {t('backlog.export')}
                            </AppButton>
                        </Tooltip>
                    </Stack>

                    <Grid container spacing={2}>
                        <Grid size={{ md: 3, xs: 6 }}>
                            {renderStatistic(
                                t('summary.estimated'),
                                `${summary.estimatedStories}/${summary.stories.length}`
                            )}
                        </Grid>
                        <Grid size={{ md: 3, xs: 6 }}>
                            {renderStatistic(t('summary.points'), String(summary.totalPoints))}
                        </Grid>
                        <Grid size={{ md: 3, xs: 6 }}>
                            {renderStatistic(t('summary.rounds'), String(totalRounds))}
                        </Grid>
                        <Grid size={{ md: 3, xs: 6 }}>
                            {renderStatistic(
                                t('summary.duration'),
                                formatDuration(summary.durationMs)
                            )}
                        </Grid>
                    </Grid>

                    {unestimated > 0 && (
                        <Typography color="text.secondary">
                            {t('summary.unestimated', { total: unestimated })}
                        </Typography>
                    )}

                    {summary.stories.length === 0 ? (
                        <Typography color="text.secondary">{t('summary.empty')}</Typography>
                    ) : (
                        <Stack spacing={1}>
                            {summary.stories.map((story, index) => (
                                <Accordion disableGutters key={story.storyId} variant="outlined">
                                    <AccordionSummary expandIcon={<DownOutlined aria-hidden />}>
                                        <Stack
                                            direction="row"
                                            spacing={1}
                                            sx={{
                                                alignItems: 'center',
                                                flex: 1,
                                                flexWrap: 'wrap',
                                                minWidth: 0,
                                            }}
                                            useFlexGap
                                        >
                                            <Typography sx={{ fontWeight: 600 }}>
                                                {`${index + 1}. ${story.title}`}
                                            </Typography>
                                            {story.rounds.length > 0 && (
                                                <Chip
                                                    label={t('backlog.rounds', {
                                                        count: story.rounds.length,
                                                    })}
                                                    size="small"
                                                />
                                            )}
                                            {story.finalEstimate !== null && (
                                                <Chip
                                                    label={t('backlog.score', {
                                                        value: story.finalEstimate,
                                                    })}
                                                    size="small"
                                                />
                                            )}
                                        </Stack>
                                    </AccordionSummary>
                                    <AccordionDetails>
                                        <StoryBreakdown story={roomState.stories[index]} />
                                    </AccordionDetails>
                                </Accordion>
                            ))}
                        </Stack>
                    )}
                </Stack>
            </DialogContent>
        </Dialog>
    );
};
