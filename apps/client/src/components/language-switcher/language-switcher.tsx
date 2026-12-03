import { GlobalOutlined } from '@ant-design/icons';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import React, { useState } from 'react';

import { LANGUAGES, LANGUAGE_SHORT_LABELS, Language } from '../../i18n/languages';
import { useTranslation } from '../../i18n/use-translation';
import { AppButton } from '../app-button/app-button';

/** Corner the language menu opens from, relative to its trigger. */
const MENU_ANCHOR_ORIGIN = { horizontal: 'right', vertical: 'top' } as const;

/**
 * Language picker for the application bar.
 *
 * A menu rather than a two-state switch: a switch would have to assume there
 * are only ever two languages, and its label would lie the moment a third
 * ships.
 *
 * The compact code on the button makes the active language visible without
 * opening the menu, while the accessible label still spells it out.
 */
export const LanguageSwitcher: React.FC = () => {
    const { language, setLanguage, t } = useTranslation();
    const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);

    const closeMenu = (): void => setMenuAnchor(null);
    const openMenu = (event: React.MouseEvent<HTMLElement>): void =>
        setMenuAnchor(event.currentTarget);
    const selectLanguage = (code: Language): void => {
        setLanguage(code);
        closeMenu();
    };

    return (
        <>
            <Tooltip title={t('nav.language')}>
                <AppButton
                    aria-expanded={Boolean(menuAnchor)}
                    aria-haspopup="menu"
                    aria-label={t('nav.language.current', {
                        code: LANGUAGE_SHORT_LABELS[language],
                        language: t(`language.${language}`),
                    })}
                    onClick={openMenu}
                    startIcon={<GlobalOutlined aria-hidden />}
                    variant="text"
                >
                    {LANGUAGE_SHORT_LABELS[language]}
                </AppButton>
            </Tooltip>

            <Menu
                anchorEl={menuAnchor}
                anchorOrigin={MENU_ANCHOR_ORIGIN}
                onClose={closeMenu}
                open={Boolean(menuAnchor)}
                transformOrigin={MENU_ANCHOR_ORIGIN}
            >
                {LANGUAGES.map((code: Language) => (
                    <MenuItem
                        key={code}
                        onClick={() => selectLanguage(code)}
                        selected={code === language}
                    >
                        {/* The language name is a part in another language, so it
                            carries its own `lang` for screen readers. */}
                        <span lang={code}>{t(`language.${code}`)}</span>
                    </MenuItem>
                ))}
            </Menu>
        </>
    );
};
