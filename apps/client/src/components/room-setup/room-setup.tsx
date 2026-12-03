import { CloseOutlined } from '@ant-design/icons';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH } from '@planitpoker/shared';
import React, { useState } from 'react';

import { useTranslation } from '../../i18n/use-translation';
import { AddStoriesModal } from '../add-stories-modal/add-stories-modal';
import { AppButton } from '../app-button/app-button';
import { useRoomSetup } from './room-setup.hooks';

/**
 * First-run screen for a room whose backlog is still empty.
 *
 * Admins stage the opening stories here, one at a time or through the bulk
 * dialog; everyone else sees a waiting card, because only an admin can create
 * the opening story. The room title and the deck live in the settings modal,
 * so this screen never duplicates them.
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
                            <label htmlFor="setup-story-title">{t('setup.story.title')}</label>
                            <TextField
                                fullWidth
                                id="setup-story-title"
                                onChange={(event) => model.setStoryTitle(event.target.value)}
                                placeholder={t('setup.story.title.placeholder')}
                                size="small"
                                slotProps={{ htmlInput: { maxLength: MAX_TITLE_LENGTH } }}
                                value={model.storyTitle}
                            />
                        </Stack>

                        <Stack spacing={0.5}>
                            <label htmlFor="setup-story-description">
                                {t('setup.story.description')}
                            </label>
                            <TextField
                                fullWidth
                                id="setup-story-description"
                                multiline
                                onChange={(event) => model.setStoryDescription(event.target.value)}
                                placeholder={t('setup.story.description.placeholder')}
                                rows={2}
                                size="small"
                                slotProps={{ htmlInput: { maxLength: MAX_DESCRIPTION_LENGTH } }}
                                value={model.storyDescription}
                            />
                        </Stack>

                        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }} useFlexGap>
                            <AppButton
                                disabled={model.storyTitle.trim().length === 0}
                                fullWidthOnMobile
                                onClick={model.addStagedStory}
                                variant="contained"
                            >
                                {t('setup.story.add')}
                            </AppButton>
                            <AppButton
                                fullWidthOnMobile
                                onClick={openAddStories}
                                variant="outlined"
                            >
                                {t('setup.bulk.several')}
                            </AppButton>
                        </Stack>

                        <Divider sx={{ m: 0 }} />

                        <Stack spacing={1}>
                            <Typography sx={{ fontWeight: 600 }}>{t('setup.staged')}</Typography>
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
                            <AppButton
                                disabled={model.stagedStories.length === 0 || model.isStarting}
                                fullWidthOnMobile
                                onClick={model.startEstimating}
                                variant="contained"
                            >
                                {t('setup.start')}
                            </AppButton>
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
