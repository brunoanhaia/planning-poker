import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { AVATAR_COLORS, AVATARS, MAX_NAME_LENGTH } from '@planitpoker/shared';
import React from 'react';

import { useTranslation } from '../../i18n/use-translation';
import { AppButton } from '../app-button/app-button';
import { COLOR_NAME_KEYS } from './participant-profile.utils';

/** Diameter of the round avatar and swatch controls, matching the previous 32 px button. */
const PICKER_BUTTON_SIZE = 36;

/** Diameter of the colour dot drawn inside a swatch button. */
const COLOR_DOT_SIZE = 12;

export interface ParticipantProfileProps {
    avatar: string;
    color: string;
    displayName: string;
    onAvatarChange: (avatar: string) => void;
    onColorChange: (color: string) => void;
    onDisplayNameChange: (displayName: string) => void;
    /** Closes the full picker when the lobby opened it from the compact summary. */
    onDone?: () => void;
}

/**
 * Step 1 of both onboarding flows: the identity shown to the rest of the room.
 */
export const ParticipantProfile: React.FC<ParticipantProfileProps> = ({
    avatar,
    color,
    displayName,
    onAvatarChange,
    onColorChange,
    onDisplayNameChange,
    onDone,
}) => {
    const { t } = useTranslation();
    const theme = useTheme();

    /**
     * Selection ring for a swatch.
     *
     * The dot keeps the swatch's own colour, which a primary fill would hide for
     * the blue and indigo options. The ring uses the contrast-checked border
     * token instead of that colour: amber and pink do not reach 3:1 on the light
     * surface, and a marker that vanishes for one option is worse than a neutral
     * one.
     */
    const selectedRing = () => ({
        borderColor: theme.palette.divider,
        boxShadow: `0 0 0 2px ${theme.palette.background.paper}, 0 0 0 4px ${theme.palette.divider}`,
    });

    /** Geometry shared by the avatar and colour controls. */
    const pickerButtonSx = {
        borderRadius: '50%',
        height: PICKER_BUTTON_SIZE,
        minWidth: PICKER_BUTTON_SIZE,
        padding: 0,
        width: PICKER_BUTTON_SIZE,
    };

    return (
        <Stack spacing={1.5}>
            <div>
                <label htmlFor="profile-display-name">{t('profile.name.aria')}</label>
                <TextField
                    fullWidth
                    id="profile-display-name"
                    onChange={(event) => onDisplayNameChange(event.target.value)}
                    placeholder={t('profile.name.placeholder')}
                    size="small"
                    slotProps={{ htmlInput: { maxLength: MAX_NAME_LENGTH } }}
                    value={displayName}
                    variant="outlined"
                />
            </div>

            <Stack spacing={1}>
                <Typography component="span" id="profile-avatar-label">
                    {t('profile.avatar')}
                </Typography>
                <Stack
                    aria-labelledby="profile-avatar-label"
                    direction="row"
                    role="group"
                    spacing={1}
                    sx={{ flexWrap: 'wrap' }}
                    useFlexGap
                >
                    {AVATARS.map((option) => (
                        <AppButton
                            aria-label={t('profile.avatar.aria', { avatar: option })}
                            aria-pressed={avatar === option}
                            key={option}
                            onClick={() => onAvatarChange(option)}
                            sx={pickerButtonSx}
                            variant={avatar === option ? 'contained' : 'outlined'}
                        >
                            {option}
                        </AppButton>
                    ))}
                </Stack>
            </Stack>

            <Stack spacing={1}>
                <Typography component="span" id="profile-color-label">
                    {t('profile.color')}
                </Typography>
                <Stack
                    aria-labelledby="profile-color-label"
                    direction="row"
                    role="group"
                    spacing={1}
                    sx={{ flexWrap: 'wrap' }}
                    useFlexGap
                >
                    {AVATAR_COLORS.map((option) => {
                        const optionName = t(COLOR_NAME_KEYS[option]);
                        const isSelected = color === option;

                        return (
                            <Tooltip key={option} title={optionName}>
                                <AppButton
                                    aria-label={t('profile.color.aria', { color: optionName })}
                                    aria-pressed={isSelected}
                                    onClick={() => onColorChange(option)}
                                    sx={{
                                        ...pickerButtonSx,
                                        ...(isSelected ? selectedRing() : {}),
                                    }}
                                    variant="outlined"
                                >
                                    {/* A plain dot rather than a MUI Badge: the colour
                                        is the control's only content, not an overlay on
                                        an anchored icon. */}
                                    <Box
                                        sx={{
                                            bgcolor: option,
                                            borderRadius: '50%',
                                            height: COLOR_DOT_SIZE,
                                            width: COLOR_DOT_SIZE,
                                        }}
                                    />
                                </AppButton>
                            </Tooltip>
                        );
                    })}
                </Stack>
            </Stack>

            {onDone && (
                <AppButton
                    disabled={displayName.trim().length === 0}
                    fullWidth
                    onClick={onDone}
                    variant="outlined"
                >
                    {t('profile.compact.done')}
                </AppButton>
            )}
        </Stack>
    );
};
