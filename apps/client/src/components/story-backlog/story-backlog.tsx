import {
    DeleteOutlined,
    DownloadOutlined,
    EditOutlined,
    PlayCircleOutlined,
    PlusOutlined,
    ProfileOutlined,
    UploadOutlined,
} from '@ant-design/icons';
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
import IconButton from '@mui/material/IconButton';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { EstimateValue, MAX_STORIES_PER_ROOM, RoomState, Story } from '@planitpoker/shared';
import React, { useState } from 'react';

import { useSocket } from '../../context/socket-context/use-socket';
import { TranslationKey } from '../../i18n/dictionary';
import { Translate } from '../../i18n/i18n-context';
import { useTranslation } from '../../i18n/use-translation';
import { AppButton } from '../app-button/app-button';
import { DeckChipPicker } from '../deck-chip-picker/deck-chip-picker';
import { StoryBreakdownModal } from '../story-breakdown-modal/story-breakdown-modal';
import { buildBacklogCsvFilename, escapeCsvCell, parseBulkStories } from './story-backlog.utils';

/** CSV columns emitted by the export, in order. */
const CSV_COLUMNS = ['ID', 'Title', 'Description', 'Status', 'Final Estimate'] as const;

/** Padding applied to each area of the backlog, in pixels. */
const PANEL_PADDING = 16;

/** Width of a story title before it collapses to an ellipsis.
 *  The pixel cap keeps the layout stable when a fallback font has wide digit
 *  glyphs, since `ch` is derived from that glyph's advance. */
const STORY_TITLE_MAX_WIDTH = 'min(28ch, 220px)';

/** Diameter of the status dot drawn before a story status label, in pixels. */
const STATUS_DOT_SIZE = 8;

/** How long a bulk-import report stays visible, in milliseconds. */
const SNACK_DURATION = 4000;

/** Palette token painting the dot that precedes each story status label. */
const STATUS_DOT_COLORS: Record<Story['status'], string> = {
    completed: 'success.main',
    estimating: 'info.main',
    pending: 'text.disabled',
};

/** Dictionary keys naming each story status. */
const STATUS_LABEL_KEYS: Record<Story['status'], TranslationKey> = {
    completed: 'backlog.status.done',
    estimating: 'backlog.status.estimating',
    pending: 'backlog.status.pending',
};

/** The story whose score is currently being edited, plus its draft value. */
interface ScoreDraft {
    currentScore: EstimateValue | undefined;
    id: string;
    title: string;
}

/** A bulk-import report shown in the local snackbar. */
interface SnackMessage {
    severity: 'success' | 'warning';
    text: string;
}

/** Converts a draft value to the number or string the server expects. */
const toFinalEstimate = (value: string): number | string => {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? value : parsed;
};

/** Renders the story lifecycle as a status dot and its label. */
const renderStoryStatus = (status: Story['status'], t: Translate): React.ReactNode => (
    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
        <Box
            sx={{
                bgcolor: STATUS_DOT_COLORS[status],
                borderRadius: '50%',
                flex: '0 0 auto',
                height: STATUS_DOT_SIZE,
                width: STATUS_DOT_SIZE,
            }}
        />
        <Typography color="text.secondary" variant="body2">
            {t(STATUS_LABEL_KEYS[status])}
        </Typography>
    </Stack>
);

/** Triggers a client side CSV download for the whole backlog. */
const downloadBacklogCsv = (room: RoomState): void => {
    const header = CSV_COLUMNS.map(escapeCsvCell).join(',');
    const rows = room.stories.map((story) =>
        [story.id, story.title, story.description || '', story.status, story.finalEstimate ?? '']
            .map(escapeCsvCell)
            .join(',')
    );

    const link = document.createElement('a');
    link.setAttribute(
        'href',
        `data:text/csv;charset=utf-8,${encodeURIComponent([header, ...rows].join('\n'))}`
    );
    link.setAttribute('download', buildBacklogCsvFilename(room.title));
    document.body.appendChild(link);
    link.click();
    link.remove();
};

/** Handlers the backlog row binds to its per-story controls. */
interface StoryRowActions {
    onBreakdown: (storyId: string) => void;
    onDelete: (storyId: string) => void;
    onEdit: (story: Story) => void;
    onEstimate: (index: number) => void;
}

/** One backlog entry plus the state its controls depend on. */
interface StoryRowProps {
    actions: StoryRowActions;
    index: number;
    isActive: boolean;
    isAdmin: boolean;
    isEnded: boolean;
    isFirst: boolean;
    showDelete: boolean;
    story: Story;
    t: Translate;
}

/** Renders one story row: title, status badges and the actions bound to it. */
const renderStoryRow = ({
    actions,
    index,
    isActive,
    isAdmin,
    isEnded,
    isFirst,
    showDelete,
    story,
    t,
}: StoryRowProps): React.ReactNode => {
    const hasEstimate = story.finalEstimate !== undefined && story.finalEstimate !== null;

    return (
        <Stack
            component="li"
            direction="row"
            key={story.id}
            spacing={1}
            sx={{
                alignItems: 'center',
                borderColor: 'divider',
                borderTop: isFirst ? undefined : '1px solid',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                p: `${PANEL_PADDING}px`,
            }}
            useFlexGap
        >
            <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
                <Stack
                    direction="row"
                    spacing={0.5}
                    sx={{ alignItems: 'center', flexWrap: 'wrap' }}
                    useFlexGap
                >
                    <Tooltip title={story.title}>
                        <Typography noWrap sx={{ maxWidth: STORY_TITLE_MAX_WIDTH }}>
                            {`${index + 1}. ${story.title}`}
                        </Typography>
                    </Tooltip>
                    {renderStoryStatus(story.status, t)}
                    {hasEstimate && (
                        <Chip
                            label={t('backlog.score', {
                                value: String(story.finalEstimate),
                            })}
                            size="small"
                        />
                    )}
                    {story.rounds.length > 0 && (
                        <Chip
                            label={t('backlog.rounds', {
                                count: story.rounds.length,
                            })}
                            size="small"
                        />
                    )}
                </Stack>
                {story.description && (
                    <Typography color="text.secondary">{story.description}</Typography>
                )}
            </Stack>

            <Stack direction="row" spacing={0.5}>
                <Tooltip title={t('backlog.breakdown')}>
                    <IconButton
                        aria-label={t('backlog.breakdown')}
                        onClick={() => actions.onBreakdown(story.id)}
                        size="small"
                    >
                        <ProfileOutlined aria-hidden />
                    </IconButton>
                </Tooltip>

                {isAdmin && !isEnded && (
                    <>
                        <Tooltip title={t('backlog.edit.aria', { title: story.title })}>
                            <IconButton
                                aria-label={t('backlog.edit.aria', { title: story.title })}
                                onClick={() => actions.onEdit(story)}
                                size="small"
                            >
                                <EditOutlined aria-hidden />
                            </IconButton>
                        </Tooltip>
                        {!isActive && (
                            <Tooltip title={t('backlog.estimate.aria', { title: story.title })}>
                                <IconButton
                                    aria-label={t('backlog.estimate.aria', {
                                        title: story.title,
                                    })}
                                    onClick={() => actions.onEstimate(index)}
                                    size="small"
                                >
                                    <PlayCircleOutlined aria-hidden />
                                </IconButton>
                            </Tooltip>
                        )}
                        {showDelete && (
                            <Tooltip title={t('backlog.delete.aria', { title: story.title })}>
                                <IconButton
                                    aria-label={t('backlog.delete.aria', {
                                        title: story.title,
                                    })}
                                    color="error"
                                    onClick={() => actions.onDelete(story.id)}
                                    size="small"
                                >
                                    <DeleteOutlined aria-hidden />
                                </IconButton>
                            </Tooltip>
                        )}
                    </>
                )}
            </Stack>
        </Stack>
    );
};

/**
 * The room's story list, plus the admin-only authoring and import actions.
 *
 * Each story is a wrapping flex row: title and badges on one line, the admin
 * controls on the next when space runs out, so the two can never overlap.
 */
export const StoryBacklog: React.FC = () => {
    const {
        addStory,
        bulkAddStories,
        deleteStory,
        isAdmin,
        roomState,
        setCurrentStory,
        updateStoryEstimate,
    } = useSocket();
    const { t } = useTranslation();

    const [isAdding, setIsAdding] = useState(false);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [scoreDraft, setScoreDraft] = useState<null | ScoreDraft>(null);
    const [editScoreValue, setEditScoreValue] = useState('');
    const [isBulkOpen, setIsBulkOpen] = useState(false);
    const [bulkText, setBulkText] = useState('');
    const [pendingStoryIndex, setPendingStoryIndex] = useState<null | number>(null);
    const [breakdownStoryId, setBreakdownStoryId] = useState<null | string>(null);
    const [snack, setSnack] = useState<null | SnackMessage>(null);

    if (!roomState) {
        return null;
    }

    const closeAddForm = () => {
        setIsAdding(false);
        setTitle('');
        setDescription('');
    };

    // The server freezes content changes at the end; the dialogs and their
    // submit callbacks mirror that so an already-open dialog cannot report a
    // successful mutation the server refused.
    const handleCreateStory = (event: React.FormEvent) => {
        event.preventDefault();
        if (roomState.isEnded || !title.trim()) {
            return;
        }
        addStory(title.trim(), description.trim() || undefined);
        closeAddForm();
    };

    const handleBulkImport = () => {
        if (roomState.isEnded) {
            return;
        }
        const parsed = parseBulkStories(bulkText);
        // A room holds a bounded backlog, and the import travels as a bounded
        // number of frames, so the paste is capped at what the room can still
        // take instead of overflowing both.
        const capacity = Math.max(0, MAX_STORIES_PER_ROOM - roomState.stories.length);
        const stories = parsed.slice(0, capacity);
        if (stories.length === 0) {
            // Nothing usable in the paste is a different problem from a full
            // backlog, and telling an admin the wrong one wastes their time.
            const nothingToImport = parsed.length === 0;
            const warning = nothingToImport
                ? t('backlog.imported.none')
                : t('backlog.imported.skipped', {
                      max: MAX_STORIES_PER_ROOM,
                      skipped: parsed.length,
                  });
            setSnack({ severity: 'warning', text: warning });
            return;
        }
        bulkAddStories(stories);
        setBulkText('');
        setIsBulkOpen(false);
        setSnack({ severity: 'success', text: t('backlog.imported', { count: stories.length }) });
        if (parsed.length > stories.length) {
            setSnack({
                severity: 'warning',
                text: t('backlog.imported.skipped', {
                    max: MAX_STORIES_PER_ROOM,
                    skipped: parsed.length - stories.length,
                }),
            });
        }
    };

    const openScoreDraft = (story: Story) => {
        if (roomState.isEnded) {
            return;
        }
        setScoreDraft({ currentScore: story.finalEstimate, id: story.id, title: story.title });
        setEditScoreValue(
            story.finalEstimate !== undefined && story.finalEstimate !== null
                ? String(story.finalEstimate)
                : ''
        );
    };

    const closeScoreDraft = () => {
        setScoreDraft(null);
        setEditScoreValue('');
    };

    const saveScoreDraft = () => {
        if (roomState.isEnded || !scoreDraft || !editScoreValue.trim()) {
            return;
        }
        updateStoryEstimate(scoreDraft.id, toFinalEstimate(editScoreValue.trim()));
        closeScoreDraft();
    };

    const storyRowActions: StoryRowActions = {
        onBreakdown: setBreakdownStoryId,
        onDelete: deleteStory,
        onEdit: openScoreDraft,
        onEstimate: setPendingStoryIndex,
    };

    return (
        <>
            <Card>
                <CardHeader
                    slotProps={{ title: { sx: { fontWeight: 600 }, variant: 'h6' } }}
                    sx={{ borderBottom: '1px solid', borderColor: 'divider' }}
                    title={t('backlog.title', { total: roomState.stories.length })}
                />
                <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
                    <Stack
                        direction="row"
                        spacing={1}
                        sx={{ flexWrap: 'wrap', p: `${PANEL_PADDING}px` }}
                        useFlexGap
                    >
                        {isAdmin && !roomState.isEnded && (
                            <>
                                <AppButton
                                    fullWidthOnMobile
                                    onClick={() => setIsAdding((previous) => !previous)}
                                    startIcon={<PlusOutlined aria-hidden />}
                                    variant="contained"
                                >
                                    {t('backlog.add')}
                                </AppButton>
                                <Tooltip title={t('backlog.bulk')}>
                                    <IconButton
                                        aria-label={t('backlog.bulk.aria')}
                                        onClick={() => setIsBulkOpen(true)}
                                    >
                                        <UploadOutlined aria-hidden />
                                    </IconButton>
                                </Tooltip>
                            </>
                        )}

                        <Tooltip title={t('backlog.export')}>
                            <IconButton
                                aria-label={t('backlog.export.aria')}
                                onClick={() => downloadBacklogCsv(roomState)}
                            >
                                <DownloadOutlined aria-hidden />
                            </IconButton>
                        </Tooltip>
                    </Stack>

                    {isAdding && isAdmin && !roomState.isEnded && (
                        <form onSubmit={handleCreateStory}>
                            <Stack spacing={1} sx={{ p: `${PANEL_PADDING}px` }}>
                                <Typography sx={{ fontWeight: 600 }}>{t('backlog.new')}</Typography>

                                <Stack spacing={0.5}>
                                    <label htmlFor="backlog-new-story-title">
                                        {t('backlog.titleLabel')}
                                    </label>
                                    <TextField
                                        fullWidth
                                        id="backlog-new-story-title"
                                        onChange={(event) => setTitle(event.target.value)}
                                        size="small"
                                        value={title}
                                    />
                                </Stack>

                                <Stack spacing={0.5}>
                                    <label htmlFor="backlog-new-story-description">
                                        {t('backlog.description')}
                                    </label>
                                    <TextField
                                        fullWidth
                                        id="backlog-new-story-description"
                                        multiline
                                        minRows={2}
                                        onChange={(event) => setDescription(event.target.value)}
                                        size="small"
                                        value={description}
                                    />
                                </Stack>

                                <Stack
                                    direction="row"
                                    spacing={1}
                                    sx={{ justifyContent: 'flex-end' }}
                                >
                                    <AppButton onClick={closeAddForm} variant="outlined">
                                        {t('common.cancel')}
                                    </AppButton>
                                    <AppButton
                                        disabled={!title.trim()}
                                        type="submit"
                                        variant="contained"
                                    >
                                        {t('backlog.save')}
                                    </AppButton>
                                </Stack>
                            </Stack>
                        </form>
                    )}

                    {roomState.stories.length === 0 ? (
                        <Stack sx={{ alignItems: 'center', p: `${PANEL_PADDING}px` }}>
                            <Typography color="text.secondary">{t('backlog.empty')}</Typography>
                        </Stack>
                    ) : (
                        <Stack component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                            {roomState.stories.map((story, index) =>
                                renderStoryRow({
                                    actions: storyRowActions,
                                    index,
                                    isActive: index === roomState.currentStoryIndex,
                                    isAdmin,
                                    isEnded: roomState.isEnded,
                                    isFirst: index === 0,
                                    showDelete: roomState.stories.length > 1,
                                    story,
                                    t,
                                })
                            )}
                        </Stack>
                    )}
                </CardContent>
            </Card>

            <Dialog
                aria-labelledby="backlog-edit-title"
                fullWidth
                maxWidth="sm"
                onClose={closeScoreDraft}
                open={Boolean(scoreDraft) && !roomState.isEnded}
            >
                <DialogTitle id="backlog-edit-title">{t('backlog.edit.title')}</DialogTitle>
                <DialogContent>
                    <Stack spacing={1.5}>
                        <Typography color="text.secondary">
                            {t('backlog.edit.body', { title: scoreDraft?.title ?? '' })}
                        </Typography>

                        <Stack spacing={0.5}>
                            <label htmlFor="backlog-story-score">{t('backlog.edit.label')}</label>
                            <TextField
                                fullWidth
                                id="backlog-story-score"
                                onChange={(event) => setEditScoreValue(event.target.value)}
                                placeholder={t('backlog.edit.placeholder')}
                                size="small"
                                value={editScoreValue}
                            />
                        </Stack>

                        <DeckChipPicker
                            activeValue={editScoreValue}
                            deck={roomState.activeDeck}
                            onSelect={(value) => setEditScoreValue(String(value))}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions sx={{ flexWrap: 'wrap', justifyContent: 'space-between' }}>
                    <AppButton
                        color="error"
                        disabled={scoreDraft?.currentScore == null || roomState.isEnded}
                        onClick={() => {
                            if (scoreDraft && !roomState.isEnded) {
                                updateStoryEstimate(scoreDraft.id, null);
                                closeScoreDraft();
                            }
                        }}
                        variant="outlined"
                    >
                        {t('results.resetScore')}
                    </AppButton>
                    <Stack direction="row" spacing={1}>
                        <AppButton onClick={closeScoreDraft} variant="outlined">
                            {t('common.cancel')}
                        </AppButton>
                        <AppButton
                            disabled={!editScoreValue.trim()}
                            onClick={saveScoreDraft}
                            variant="contained"
                        >
                            {t('backlog.saveScore')}
                        </AppButton>
                    </Stack>
                </DialogActions>
            </Dialog>

            <Dialog
                aria-labelledby="backlog-import-title"
                fullWidth
                maxWidth="sm"
                onClose={() => setIsBulkOpen(false)}
                open={isBulkOpen && !roomState.isEnded}
            >
                <DialogTitle id="backlog-import-title">{t('backlog.import.title')}</DialogTitle>
                <DialogContent>
                    <Stack spacing={1.5}>
                        <Typography color="text.secondary">{t('backlog.import.hint')}</Typography>

                        <Stack spacing={0.5}>
                            <label htmlFor="backlog-bulk-text">{t('backlog.import.label')}</label>
                            <TextField
                                fullWidth
                                id="backlog-bulk-text"
                                multiline
                                minRows={8}
                                onChange={(event) => setBulkText(event.target.value)}
                                placeholder={t('backlog.import.placeholder')}
                                size="small"
                                value={bulkText}
                            />
                        </Stack>
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <AppButton onClick={() => setIsBulkOpen(false)} variant="outlined">
                        {t('common.cancel')}
                    </AppButton>
                    <AppButton
                        disabled={!bulkText.trim()}
                        onClick={handleBulkImport}
                        variant="contained"
                    >
                        {t('backlog.import.button')}
                    </AppButton>
                </DialogActions>
            </Dialog>

            <Dialog
                aria-labelledby="backlog-change-title"
                maxWidth="xs"
                onClose={() => setPendingStoryIndex(null)}
                open={pendingStoryIndex !== null && !roomState.isEnded}
            >
                <DialogTitle id="backlog-change-title">{t('backlog.change.title')}</DialogTitle>
                <DialogContent>
                    <Typography>{t('backlog.change.body')}</Typography>
                </DialogContent>
                <DialogActions>
                    <AppButton onClick={() => setPendingStoryIndex(null)} variant="outlined">
                        {t('common.cancel')}
                    </AppButton>
                    <AppButton
                        onClick={() => {
                            if (pendingStoryIndex !== null && !roomState.isEnded) {
                                setCurrentStory(pendingStoryIndex);
                                setPendingStoryIndex(null);
                            }
                        }}
                        variant="contained"
                    >
                        {t('backlog.change.ok')}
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

            <StoryBreakdownModal
                onClose={() => setBreakdownStoryId(null)}
                story={roomState.stories.find((story) => story.id === breakdownStoryId) ?? null}
            />
        </>
    );
};
