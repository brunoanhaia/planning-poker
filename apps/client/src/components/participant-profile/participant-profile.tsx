import { AVATAR_COLORS, AVATARS, MAX_NAME_LENGTH } from '@planitpoker/shared';
import { Badge, Button, Flex, Input, theme, Tooltip, Typography } from 'antd';
import React from 'react';

import { useTranslation } from '../../i18n/use-translation';
import { COLOR_NAME_KEYS } from './participant-profile.utils';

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
    const { token } = theme.useToken();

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
        borderColor: token.colorBorder,
        boxShadow: `0 0 0 2px ${token.colorBgContainer}, 0 0 0 4px ${token.colorBorder}`,
    });

    return (
        <Flex gap={12} vertical>
            <div>
                <label htmlFor="profile-display-name">{t('profile.name.aria')}</label>
                <Input
                    id="profile-display-name"
                    maxLength={MAX_NAME_LENGTH}
                    onChange={(event) => onDisplayNameChange(event.target.value)}
                    placeholder={t('profile.name.placeholder')}
                    value={displayName}
                />
            </div>

            <Flex gap={8} vertical>
                <Typography.Text id="profile-avatar-label">{t('profile.avatar')}</Typography.Text>
                <Flex aria-labelledby="profile-avatar-label" gap={8} role="group" wrap>
                    {AVATARS.map((option) => (
                        <Button
                            aria-label={t('profile.avatar.aria', { avatar: option })}
                            aria-pressed={avatar === option}
                            key={option}
                            onClick={() => onAvatarChange(option)}
                            shape="circle"
                            type={avatar === option ? 'primary' : 'default'}
                        >
                            {option}
                        </Button>
                    ))}
                </Flex>
            </Flex>

            <Flex gap={8} vertical>
                <Typography.Text id="profile-color-label">{t('profile.color')}</Typography.Text>
                <Flex aria-labelledby="profile-color-label" gap={8} role="group" wrap>
                    {AVATAR_COLORS.map((option) => {
                        const optionName = t(COLOR_NAME_KEYS[option]);
                        const isSelected = color === option;

                        return (
                            <Tooltip key={option} title={optionName}>
                                <Button
                                    aria-label={t('profile.color.aria', { color: optionName })}
                                    aria-pressed={isSelected}
                                    onClick={() => onColorChange(option)}
                                    shape="circle"
                                    style={isSelected ? selectedRing() : undefined}
                                >
                                    <Badge color={option} />
                                </Button>
                            </Tooltip>
                        );
                    })}
                </Flex>
            </Flex>

            {onDone && (
                <Button block disabled={displayName.trim().length === 0} onClick={onDone}>
                    {t('profile.compact.done')}
                </Button>
            )}
        </Flex>
    );
};
