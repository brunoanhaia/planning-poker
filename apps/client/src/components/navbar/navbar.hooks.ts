import { EyeInvisibleOutlined, EyeOutlined, MoonOutlined, SunOutlined } from '@ant-design/icons';
import { Participant, RoomState } from '@planitpoker/shared';
import React, { useState } from 'react';

import { useSocket } from '../../context/socket-context/use-socket';
import { Translate } from '../../i18n/i18n-context';
import { useTranslation } from '../../i18n/use-translation';
import { ColorMode } from '../../theme/theme';
import { copyText } from '../../utils/clipboard';

/** Builds the deep link another browser can use to join this room. */
const buildInviteLink = (roomId: string): string => `${window.location.origin}/#${roomId}`;

/** An icon paired with the wording it announces. */
interface NavbarIconLabel {
    icon: React.ReactNode;
    label: string;
}

/** A copy-to-clipboard report shown in the bar's local snackbar. */
export interface NavbarSnack {
    severity: 'error' | 'success';
    text: string;
}

/** Toggle that flips the application to the opposite colour scheme. */
const getColorModeToggle = (colorMode: ColorMode, t: Translate): NavbarIconLabel =>
    colorMode === 'dark'
        ? { icon: React.createElement(SunOutlined), label: t('nav.light') }
        : { icon: React.createElement(MoonOutlined), label: t('nav.dark') };

/** Icon and wording that describe the current spectator role. */
const getSpectatorHint = (user: Participant | undefined, t: Translate): NavbarIconLabel | null => {
    if (!user) {
        return null;
    }
    return user.isSpectator
        ? {
              icon: React.createElement(EyeInvisibleOutlined, { 'aria-hidden': true }),
              label: t('nav.spectating'),
          }
        : {
              icon: React.createElement(EyeOutlined, { 'aria-hidden': true }),
              label: t('nav.voting'),
          };
};

/** Everything the bar renders, plus the actions it dispatches. */
export interface NavbarModel {
    closeRename: () => void;
    closeSnack: () => void;
    colorModeToggle: NavbarIconLabel;
    handleCopyLink: () => Promise<void>;
    isAdmin: boolean;
    isEditingTitle: boolean;
    isSpectator: boolean;
    leaveRoom: () => void;
    newTitle: string;
    openRename: () => void;
    roomState: RoomState | null;
    saveRename: () => void;
    setNewTitle: (title: string) => void;
    snack: NavbarSnack | null;
    spectatorHint: NavbarIconLabel | null;
    toggleSpectator: () => void;
}

/**
 * Binds the bar to the live room and owns its local UI state.
 *
 * Copying the invite link, renaming the room and flipping the spectator role
 * all leave the component with rendering only.
 *
 * @param colorMode - The scheme currently applied, used to label its toggle.
 * @returns The room snapshot, the derived labels and the handlers to bind.
 */
export const useNavbar = (colorMode: ColorMode): NavbarModel => {
    const { currentUserId, isAdmin, leaveRoom, roomState, toggleSpectator, updateRoomTitle } =
        useSocket();
    const { t } = useTranslation();
    const [isEditingTitle, setIsEditingTitle] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [snack, setSnack] = useState<null | NavbarSnack>(null);

    const currentUser = roomState?.participants.find((p) => p.id === currentUserId);

    const handleCopyLink = async (): Promise<void> => {
        if (!roomState) {
            return;
        }
        const copied = await copyText(buildInviteLink(roomState.id));

        if (copied) {
            setSnack({ severity: 'success', text: t('nav.copy.success') });
            return;
        }

        setSnack({ severity: 'error', text: t('nav.copy.error') });
    };

    const closeSnack = (): void => setSnack(null);

    const openRename = (): void => {
        if (!isAdmin || !roomState) {
            return;
        }
        setNewTitle(roomState.title);
        setIsEditingTitle(true);
    };

    const closeRename = (): void => setIsEditingTitle(false);

    const saveRename = (): void => {
        if (newTitle.trim()) {
            updateRoomTitle(newTitle.trim());
        }
        closeRename();
    };

    return {
        closeRename,
        closeSnack,
        colorModeToggle: getColorModeToggle(colorMode, t),
        handleCopyLink,
        isAdmin,
        isEditingTitle,
        isSpectator: Boolean(currentUser?.isSpectator),
        leaveRoom,
        newTitle,
        openRename,
        roomState,
        saveRename,
        setNewTitle,
        snack,
        spectatorHint: getSpectatorHint(currentUser, t),
        toggleSpectator,
    };
};
