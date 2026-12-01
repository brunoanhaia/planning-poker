import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Story } from '@planitpoker/shared';
import React from 'react';

import { useTranslation } from '../../i18n/use-translation';
import { RoundCard } from '../round-card/round-card';

/**
 * Round-by-round breakdown of a single story.
 *
 * Every round is a revealed snapshot, so this never exposes a card that the
 * room has not already seen.
 */
export const StoryBreakdown: React.FC<{ story: Story }> = ({ story }) => {
    const { t } = useTranslation();

    if (story.rounds.length === 0) {
        return (
            <Stack sx={{ alignItems: 'center', py: 2 }}>
                <Typography color="text.secondary" variant="body2">
                    {t('summary.noRounds')}
                </Typography>
            </Stack>
        );
    }

    return (
        <Stack spacing={1.5}>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }} useFlexGap>
                <Typography sx={{ fontWeight: 600 }} variant="body2">
                    {t('summary.final')}:
                </Typography>
                <Typography variant="body2">
                    {story.finalEstimate === null || story.finalEstimate === undefined
                        ? '—'
                        : String(story.finalEstimate)}
                </Typography>
                <Typography color="text.secondary" variant="body2">
                    {t('summary.rounds')}: {story.rounds.length}
                </Typography>
            </Stack>

            {story.rounds.map((round, index) => (
                <RoundCard index={index} key={round.id} round={round} />
            ))}
        </Stack>
    );
};
