import { EditOutlined } from '@ant-design/icons';
import Avatar from '@mui/material/Avatar';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import React from 'react';

import { useTranslation } from '../../i18n/use-translation';
import { AppButton } from '../app-button/app-button';

export interface ProfileSummaryProps {
    avatar: string;
    color: string;
    displayName: string;
    /** Reopens the full picker so the identity can be changed. */
    onEdit: () => void;
}

/**
 * The remembered identity in one row.
 *
 * Returning visitors get this instead of the twenty-odd avatar and colour
 * controls, so step 2 and the primary action stay close to the top of the card
 * on a phone. First-time visitors keep the full picker, and Edit reopens it.
 */
export const ProfileSummary: React.FC<ProfileSummaryProps> = ({
    avatar,
    color,
    displayName,
    onEdit,
}) => {
    const { t } = useTranslation();

    return (
        <Stack
            aria-label={t('profile.compact.aria', { name: displayName })}
            direction="row"
            role="group"
            spacing={1}
            sx={{ alignItems: 'center', justifyContent: 'space-between' }}
        >
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flex: 1, minWidth: 0 }}>
                <Avatar aria-hidden sx={{ bgcolor: color }}>
                    {avatar}
                </Avatar>
                <Tooltip title={displayName}>
                    <Typography noWrap sx={{ fontWeight: 600, minWidth: 0 }} variant="body2">
                        {displayName}
                    </Typography>
                </Tooltip>
            </Stack>

            <AppButton
                id="profile-edit"
                onClick={onEdit}
                startIcon={<EditOutlined aria-hidden />}
                variant="outlined"
            >
                {t('profile.compact.edit')}
            </AppButton>
        </Stack>
    );
};
