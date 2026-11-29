import { EditOutlined } from '@ant-design/icons';
import { Avatar, Button, Flex, Typography } from 'antd';
import React from 'react';

import { useTranslation } from '../../i18n/use-translation';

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
        <Flex
            align="center"
            aria-label={t('profile.compact.aria', { name: displayName })}
            gap={8}
            justify="space-between"
            role="group"
        >
            <Flex align="center" gap={8} style={{ flex: 1, minWidth: 0 }}>
                <Avatar aria-hidden style={{ backgroundColor: color }}>
                    {avatar}
                </Avatar>
                <Typography.Text ellipsis={{ tooltip: displayName }} strong>
                    {displayName}
                </Typography.Text>
            </Flex>

            <Button icon={<EditOutlined aria-hidden />} id="profile-edit" onClick={onEdit}>
                {t('profile.compact.edit')}
            </Button>
        </Flex>
    );
};
