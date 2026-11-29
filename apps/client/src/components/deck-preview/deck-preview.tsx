import { CardValue } from '@planitpoker/shared';
import { Flex, Tag, theme } from 'antd';
import React from 'react';

import { useTranslation } from '../../i18n/use-translation';

export interface DeckPreviewProps {
    /** Cards to render, in deck order. */
    values: readonly CardValue[];
    /**
     * `large` renders the landing-page showcase; `small` the inline list under
     * a deck picker, where the chips must not push the form down.
     */
    variant?: 'large' | 'small';
}

/**
 * The cards of a deck as read-only chips.
 *
 * A flat list, not a set of controls: the deck is chosen in the select above,
 * so these chips only let a sighted user compare decks at a glance. The list
 * keeps that information available to a screen reader through the shared
 * label and one list item per card.
 */
export const DeckPreview: React.FC<DeckPreviewProps> = ({ values, variant = 'small' }) => {
    const { t } = useTranslation();
    const { token } = theme.useToken();
    const isLarge = variant === 'large';

    return (
        <Flex aria-label={t('deck.aria.cards')} gap={isLarge ? 8 : 4} role="list" wrap>
            {values.map((value) => (
                <Tag
                    key={String(value)}
                    role="listitem"
                    variant="outlined"
                    style={
                        isLarge
                            ? {
                                  alignItems: 'center',
                                  display: 'inline-flex',
                                  fontSize: token.fontSizeHeading5,
                                  height: 64,
                                  justifyContent: 'center',
                                  marginInlineEnd: 0,
                                  minWidth: 44,
                                  paddingInline: 10,
                              }
                            : { marginInlineEnd: 0 }
                    }
                >
                    {value}
                </Tag>
            ))}
        </Flex>
    );
};
