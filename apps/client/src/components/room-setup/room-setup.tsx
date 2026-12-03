import { CloseOutlined, PlusOutlined } from '@ant-design/icons';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { MAX_TITLE_LENGTH } from '@planitpoker/shared';
import React, { useState } from 'react';

import { useTranslation } from '../../i18n/use-translation';
import { AddStoriesModal } from '../add-stories-modal/add-stories-modal';
import { DeckSelect } from '../deck-select/deck-select';
import { useRoomSetup } from './room-setup.hooks';

/**
 * First-run screen for a room whose backlog is still empty.
 *
 * Admins pick the deck and stage the first stories; everyone else sees a
 * waiting card, because only an admin can create the opening story.
 */
export const RoomSetup: React.FC = () => {
    const model = useRoomSetup();
    const { t } = useTranslation();
    const [isAddOpen, setIsAddOpen] = useState(false);

    const openAddStories = (): void => {
        model.clearNotice();
        setIsAddOpen(true);
    };
    const closeAddStories = (): void => setIsAddOpen(false);

    if (!model.isAdmin) {
        return (
            <Card>
                <CardContent>
                    <Stack spacing={0.5} sx={{ alignItems: 'center', textAlign: 'center' }}>
                        <Typography sx={{ fontWeight: 600 }}>{t('setup.waiting.title')}</Typography>
                        <Typography color="text.secondary">{t('setup.waiting.desc')}</Typography>
                    </Stack>
                </CardContent>
            </Card>
        );
    }

    return (
        <>
            <Card>
                <CardContent>
                    <Stack spacing={1.5}>
                        <Stack spacing={0.5}>
                            <Typography component="h2" sx={{ m: 0 }} variant="h6">
                                {t('setup.title')}
                            </Typography>
                            <Typography color="text.secondary">{t('setup.subtitle')}</Typography>
                        </Stack>

                        <Stack spacing={0.5}>
                            <label htmlFor="setup-room-title">{t('setup.room.title')}</label>
                            <TextField
                                fullWidth
                                id="setup-room-title"
                                onChange={(event) => model.setRoomTitle(event.target.value)}
                                placeholder={t('create.title.placeholder')}
                                size="small"
                                slotProps={{ htmlInput: { maxLength: MAX_TITLE_LENGTH } }}
                                value={model.roomTitle}
                            />
                        </Stack>

                        <DeckSelect
                            customDeck={model.customDeck}
                            customDeckError={model.customDeckError}
                            customDeckId="setup-custom-deck"
                            customLabel={t('setup.customDeck')}
                            deckId="setup-deck"
                            deckType={model.deckType}
                            label={t('setup.deck')}
                            onCustomDeckChange={model.setCustomDeck}
                            onDeckTypeChange={model.setDeckType}
                        />

                        <Divider sx={{ m: 0 }} />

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
                                <Typography sx={{ fontWeight: 600 }}>
                                    {t('setup.staged')}
                                </Typography>
                                <Button
                                    onClick={openAddStories}
                                    startIcon={<PlusOutlined aria-hidden />}
                                    variant="outlined"
                                >
                                    {t('setup.bulk.add')}
                                </Button>
                            </Stack>
                            {model.stagedStories.length === 0 ? (
                                <Typography color="text.secondary">
                                    {t('setup.staged.empty')}
                                </Typography>
                            ) : (
                                <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                                    {model.stagedStories.map((story, index) => (
                                        <Box component="li" key={story.key}>
                                            <Stack
                                                direction="row"
                                                spacing={1}
                                                sx={{
                                                    alignItems: 'center',
                                                    justifyContent: 'space-between',
                                                }}
                                            >
                                                <Stack sx={{ flex: 1, minWidth: 0 }}>
                                                    <Tooltip title={story.title}>
                                                        <Typography
                                                            noWrap
                                                            sx={{ display: 'block' }}
                                                        >
                                                            {story.title}
                                                        </Typography>
                                                    </Tooltip>
                                                    {story.description && (
                                                        <Tooltip title={story.description}>
                                                            <Typography
                                                                color="text.secondary"
                                                                noWrap
                                                                sx={{ display: 'block' }}
                                                            >
                                                                {story.description}
                                                            </Typography>
                                                        </Tooltip>
                                                    )}
                                                </Stack>
                                                <IconButton
                                                    aria-label={t('setup.story.remove', {
                                                        title: story.title,
                                                    })}
                                                    color="error"
                                                    onClick={() => model.removeStagedStory(index)}
                                                    size="small"
                                                >
                                                    <CloseOutlined aria-hidden />
                                                </IconButton>
                                            </Stack>
                                        </Box>
                                    ))}
                                </Box>
                            )}
                        </Stack>

                        {/* While the dialog is open it renders the same notice; two
                            live alerts would repeat the message in the DOM. */}
                        {!isAddOpen && model.notice && (
                            <Alert severity={model.notice.kind}>{model.notice.message}</Alert>
                        )}

                        <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
                            <Button
                                disabled={model.stagedStories.length === 0 || model.isStarting}
                                onClick={model.startEstimating}
                                variant="contained"
                            >
                                {t('setup.start')}
                            </Button>
                        </Stack>
                    </Stack>
                </CardContent>
            </Card>
            <AddStoriesModal
                notice={model.notice}
                onAdd={model.addStoriesFromBulk}
                onClose={closeAddStories}
                open={isAddOpen}
            />
        </>
    );
};
