import { DisconnectOutlined, EyeOutlined, MoreOutlined } from '@ant-design/icons';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { Participant } from '@planitpoker/shared';
import React, { useState } from 'react';

import { useTranslation } from '../../i18n/use-translation';
import { useParticipantMenuAction } from './participant-roster-row.hooks';
import { buildParticipantMenuItems, isParticipantMenuAction } from './participant-roster-row.utils';

/** Padding applied to each roster row, in pixels. */
const ROW_PADDING = 12;

/** Width of the participant name before it collapses to an ellipsis.
 *  The pixel cap keeps the layout stable when a fallback font has wide digit
 *  glyphs, since `ch` is derived from that glyph's advance. The wide-screen cap
 *  only engages once the roster column itself is wide enough to hold it beside
 *  the voting state and the menu. */
const NAME_MAX_WIDTH = 'min(16ch, 128px)';
const WIDE_NAME_MAX_WIDTH = 'min(24ch, 200px)';

/** Diameter of the voting-state dot, in pixels. */
const STATUS_DOT_SIZE = 8;

/** Props of {@link ParticipantRosterRow}. */
export interface ParticipantRosterRowProps {
    /** `true` when the current user may manage this participant. */
    canManage: boolean;
    /** `true` when the current user may hand over the primary host role. */
    canTransferHost: boolean;
    /** `true` when a rule must be drawn above the row to separate it from the previous one. */
    showSeparator: boolean;
    /** `true` when the row shows the current user. */
    isSelf: boolean;
    /** Participant to display. */
    participant: Participant;
}

/**
 * One entry of the participant roster: identity, voting state and — for
 * administrators — the actions they may take on that participant.
 *
 * The row is a plain flex container that wraps, so a long display name can
 * neither push the status chips out of the panel nor overlap them.
 *
 * The avatar keeps the colour the participant picked in the lobby, paired with
 * `common.black`: every colour in `AVATAR_COLORS` is light enough that black
 * clears the 4.5:1 WCAG AA ratio on it, whereas white would be as low as 2.5:1
 * on the amber and teal swatches. MUI's own default pairing (white on
 * `text.disabled`) measures 1.83:1, which is why both colours are set here.
 */
export const ParticipantRosterRow: React.FC<ParticipantRosterRowProps> = ({
    canManage,
    canTransferHost,
    isSelf,
    participant,
    showSeparator,
}) => {
    const runAction = useParticipantMenuAction();
    const { t } = useTranslation();
    const theme = useTheme();
    const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

    const handleMenuAction = (key: React.Key) => {
        setMenuAnchor(null);
        if (isParticipantMenuAction(key)) {
            runAction(key, participant);
        }
    };

    const menuItems = buildParticipantMenuItems({ canTransferHost, participant, t });

    return (
        <Stack
            component="li"
            direction="row"
            spacing={1}
            sx={{
                alignItems: 'center',
                borderTop: showSeparator ? `1px solid ${theme.palette.divider}` : undefined,
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                minWidth: 0,
                p: `${ROW_PADDING}px`,
            }}
            useFlexGap
        >
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
                <Avatar
                    aria-hidden
                    sx={{ bgcolor: participant.color, color: theme.palette.common.black }}
                >
                    {participant.avatar}
                </Avatar>
                <Tooltip title={participant.name}>
                    <Typography
                        noWrap
                        sx={{
                            maxWidth: { xs: NAME_MAX_WIDTH, xl: WIDE_NAME_MAX_WIDTH },
                            minWidth: 0,
                        }}
                    >
                        {participant.name}
                    </Typography>
                </Tooltip>
                {isSelf && <Typography color="text.secondary">{t('participants.you')}</Typography>}
            </Stack>

            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                {!participant.isOnline && (
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                        <DisconnectOutlined aria-hidden />
                        <Typography color="text.secondary">{t('participants.offline')}</Typography>
                    </Stack>
                )}
                {participant.isOnline && participant.hasVoted && !participant.isSpectator && (
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                        <Box
                            sx={{
                                bgcolor: 'success.main',
                                borderRadius: '50%',
                                height: STATUS_DOT_SIZE,
                                width: STATUS_DOT_SIZE,
                            }}
                        />
                        <Typography>{t('participants.voted')}</Typography>
                    </Stack>
                )}
                {participant.isSpectator && (
                    <Chip
                        icon={<EyeOutlined aria-hidden />}
                        label={t('participants.spectator')}
                        size="small"
                    />
                )}

                {canManage && (
                    <>
                        <Tooltip title={t('participants.menu.account')}>
                            <IconButton
                                aria-expanded={Boolean(menuAnchor)}
                                aria-haspopup="menu"
                                aria-label={t('participants.manage', { name: participant.name })}
                                onClick={(event) => setMenuAnchor(event.currentTarget)}
                                size="small"
                            >
                                <MoreOutlined aria-hidden />
                            </IconButton>
                        </Tooltip>
                        <Menu
                            anchorEl={menuAnchor}
                            onClose={() => setMenuAnchor(null)}
                            open={Boolean(menuAnchor)}
                        >
                            {menuItems.map((item) =>
                                'type' in item ? (
                                    <Divider key="divider" />
                                ) : (
                                    <MenuItem
                                        key={item.key}
                                        onClick={() => handleMenuAction(item.key)}
                                        sx={
                                            item.danger
                                                ? { color: theme.palette.error.main }
                                                : undefined
                                        }
                                    >
                                        {item.label}
                                    </MenuItem>
                                )
                            )}
                        </Menu>
                    </>
                )}
            </Stack>
        </Stack>
    );
};
