import { CloseOutlined } from '@ant-design/icons';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import { Story } from '@planitpoker/shared';
import React from 'react';

import { useTranslation } from '../../i18n/use-translation';
import { StoryBreakdown } from '../story-breakdown/story-breakdown';

/** Maximum dialog width, matching the previous modal. */
const DIALOG_MAX_WIDTH = 720;

/** Modal wrapper around {@link StoryBreakdown}, opened from a backlog row. */
export const StoryBreakdownModal: React.FC<{ onClose: () => void; story: null | Story }> = ({
    onClose,
    story,
}) => {
    const { t } = useTranslation();

    if (!story) {
        return null;
    }

    return (
        <Dialog
            aria-labelledby="breakdown-title"
            fullWidth
            maxWidth={false}
            onClose={onClose}
            open={Boolean(story)}
            sx={{ '& .MuiDialog-paper': { maxWidth: DIALOG_MAX_WIDTH } }}
        >
            <DialogTitle
                id="breakdown-title"
                sx={{
                    alignItems: 'center',
                    display: 'flex',
                    gap: 1,
                    justifyContent: 'space-between',
                }}
            >
                {t('breakdown.title', { title: story.title })}
                <IconButton aria-label={t('common.close')} onClick={onClose} size="small">
                    <CloseOutlined aria-hidden />
                </IconButton>
            </DialogTitle>
            <DialogContent>
                <StoryBreakdown story={story} />
            </DialogContent>
        </Dialog>
    );
};
