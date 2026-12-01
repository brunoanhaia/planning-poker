import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { VotingRound } from '@planitpoker/shared';
import React from 'react';

import { useTranslation } from '../../i18n/use-translation';
import { computeVoteStats, formatStatValue } from '../../utils/estimation-stats';

/** Decimals shown for the mean and the median of a round. */
const DECIMALS_MEAN = 1;

/** Decimals shown for the standard deviation of a round. */
const DECIMALS_DEVIATION = 2;

/**
 * One revealed round of a story, with its statistics and the cards behind them.
 *
 * Every value shown here was already revealed to the room, so the card lists
 * anything the participants themselves could see.
 */
export const RoundCard: React.FC<{ index: number; round: VotingRound }> = ({ index, round }) => {
    const { language, t } = useTranslation();
    const stats = computeVoteStats(
        round.votes.map((vote) => ({ name: vote.name, vote: vote.vote }))
    );
    const time = new Date(round.revealedAt).toLocaleTimeString(language, {
        hour: '2-digit',
        minute: '2-digit',
    });

    const statistics = [
        {
            key: 'average',
            label: t('results.average'),
            value: formatStatValue(stats.average, DECIMALS_MEAN),
        },
        {
            key: 'median',
            label: t('results.median'),
            value: formatStatValue(stats.median, DECIMALS_MEAN),
        },
        {
            key: 'stdev',
            label: t('results.stdev'),
            value: formatStatValue(stats.standardDeviation, DECIMALS_DEVIATION),
        },
        {
            key: 'consensus',
            label: t('results.consensus'),
            value: `${stats.consensusPercentage}%`,
        },
    ];

    return (
        <Card>
            <CardContent>
                <Stack spacing={1.5}>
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
                            {t('summary.round', { round: index + 1 })}
                        </Typography>
                        <Typography color="text.secondary" variant="body2">
                            {t('summary.revealed', { time })}
                        </Typography>
                    </Stack>

                    <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }} useFlexGap>
                        {statistics.map((statistic) => (
                            <Stack key={statistic.key} spacing={0.25}>
                                <Typography color="text.secondary" variant="caption">
                                    {statistic.label}
                                </Typography>
                                <Typography sx={{ fontWeight: 600 }} variant="h6">
                                    {statistic.value}
                                </Typography>
                            </Stack>
                        ))}
                    </Stack>

                    <Stack spacing={0.5}>
                        <Typography sx={{ fontWeight: 600 }}>{t('results.outliers')}</Typography>
                        {stats.outliers.length === 0 ? (
                            <Typography color="text.secondary" variant="body2">
                                {t('results.outliers.none')}
                            </Typography>
                        ) : (
                            <Stack
                                direction="row"
                                spacing={0.5}
                                sx={{ flexWrap: 'wrap' }}
                                useFlexGap
                            >
                                {stats.outliers.map((outlier) => (
                                    <Chip
                                        key={`${outlier.name}-${outlier.vote}`}
                                        label={`${outlier.name}: ${outlier.vote}`}
                                        size="small"
                                    />
                                ))}
                            </Stack>
                        )}
                    </Stack>

                    <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap' }} useFlexGap>
                        {round.votes.map((vote) => (
                            <Chip
                                key={vote.participantId}
                                label={`${vote.name}: ${vote.vote}`}
                                size="small"
                            />
                        ))}
                    </Stack>
                </Stack>
            </CardContent>
        </Card>
    );
};
