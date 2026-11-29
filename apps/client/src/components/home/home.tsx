import { AVATAR_COLORS, AVATARS, DeckType } from '@planitpoker/shared';
import { Alert, Avatar, Card, Col, Flex, Row, Tabs, theme, Typography } from 'antd';
import React, { useEffect, useRef, useState } from 'react';

import { useSocket } from '../../context/socket-context/use-socket';
import { useTranslation } from '../../i18n/use-translation';
import { readActiveRoom } from '../../utils/active-room';
import { CreateSessionForm } from '../create-session-form/create-session-form';
import { DeckPreview } from '../deck-preview/deck-preview';
import { JoinSessionForm } from '../join-session-form/join-session-form';
import { ParticipantProfile } from '../participant-profile/participant-profile';
import { ProfileSummary } from '../profile-summary/profile-summary';
import { SessionSwitchModal } from '../session-switch-modal/session-switch-modal';
import { useIsNarrowLobby } from './home.hooks';

/** Keys used to remember the participant profile between visits. */
const NAME_STORAGE_KEY = 'planit_name';
const AVATAR_STORAGE_KEY = 'planit_avatar';
const COLOR_STORAGE_KEY = 'planit_color';

/** Exact length of a room code, and therefore of the join deep link. */
const ROOM_CODE_LENGTH = 8;

/** Cards the landing page shows beside its copy; the full deck stays in the form. */
const SHOWCASE_CARDS = [3, 5, 8, 13, '?', '☕'] as const;

/** The three-step flow beside the form, shown from `lg` upwards. */
const HOW_IT_WORKS = ['home.how.one', 'home.how.two', 'home.how.three'] as const;

/** Reads the remembered display name; an empty string means a first visit. */
const readStoredName = (): string => localStorage.getItem(NAME_STORAGE_KEY) || '';

/** Reads the room code from a `#ABC123` deep link, when one is present. */
const readRoomCodeFromHash = (): string => {
    const hash = window.location.hash.replace('#', '').toUpperCase();
    return hash.length === ROOM_CODE_LENGTH ? hash : '';
};

/**
 * The signed-out landing screen.
 *
 * A single column that stays readable from 320px upwards: the profile picker is
 * shared by both flows, and only the second step changes with the active tab.
 */
export const Home: React.FC = () => {
    const { createRoom, joinRoom, error, clearError, pendingEntry, storedRoomStatus } = useSocket();
    const { t } = useTranslation();
    const { token } = theme.useToken();
    const isNarrow = useIsNarrowLobby();

    const roomCodeFromHash = readRoomCodeFromHash();
    const [activeTab, setActiveTab] = useState(roomCodeFromHash ? 'join' : 'create');
    const [displayName, setDisplayName] = useState(
        () => localStorage.getItem(NAME_STORAGE_KEY) || ''
    );
    const [isProfileExpanded, setIsProfileExpanded] = useState(
        () => readStoredName().trim().length === 0
    );
    const focusTargetRef = useRef<null | 'edit' | 'name'>(null);

    /**
     * Restores focus across the summary/picker replacement: the control that
     * was clicked disappears, so focus would otherwise fall back to the body.
     */
    useEffect(() => {
        const target = focusTargetRef.current;
        if (target === null) {
            return;
        }

        focusTargetRef.current = null;
        document
            .getElementById(target === 'name' ? 'profile-display-name' : 'profile-edit')
            ?.focus();
    }, [isProfileExpanded]);
    const [avatar, setAvatar] = useState(
        () => localStorage.getItem(AVATAR_STORAGE_KEY) || AVATARS[0]
    );
    const [color, setColor] = useState(
        () => localStorage.getItem(COLOR_STORAGE_KEY) || AVATAR_COLORS[0]
    );

    const [pendingSwitch, setPendingSwitch] = useState<null | {
        activeRoomId: string;
        run: () => void;
    }>(null);

    const hasDisplayName = displayName.trim().length > 0;
    const isCheckingStoredRoom = storedRoomStatus === 'checking';

    /** Compact heading shared by the two numbered lobby steps. */
    const stepTitleStyle = {
        fontSize: token.fontSizeHeading5,
        lineHeight: token.lineHeightHeading5,
        marginBlock: 0,
    } as const;

    const persistProfile = () => {
        localStorage.setItem(NAME_STORAGE_KEY, displayName);
        localStorage.setItem(AVATAR_STORAGE_KEY, avatar);
        localStorage.setItem(COLOR_STORAGE_KEY, color);
    };

    /**
     * Runs the requested action unless this browser is already in a different
     * room, in which case the switch confirmation is opened first. The stored
     * room is read here rather than during render so a session opened in
     * another tab is seen at the moment of the click.
     */
    const guard = (targetRoomId: string, run: () => void) => {
        const activeRoomId = readActiveRoom();

        if (!activeRoomId || activeRoomId === targetRoomId) {
            run();
            return;
        }

        setPendingSwitch({ activeRoomId, run });
    };

    const handleCreate = (title: string, deckType: DeckType, customDeck?: (number | string)[]) => {
        if (!hasDisplayName || isCheckingStoredRoom) {
            return;
        }
        persistProfile();
        guard('', () => {
            createRoom(displayName.trim(), avatar, color, title || undefined, deckType, customDeck);
        });
    };

    const handleJoin = (roomCode: string) => {
        if (!hasDisplayName || isCheckingStoredRoom) {
            return;
        }
        persistProfile();
        guard(roomCode, () => joinRoom(roomCode, displayName.trim(), avatar, color));
    };

    /** Continues with the action that was pending when the modal opened. */
    const handleProceed = () => {
        pendingSwitch?.run();
        setPendingSwitch(null);
    };

    /** Opens the room this browser is still bound to, instead of the requested one. */
    const handleRejoin = () => {
        if (pendingSwitch) {
            joinRoom(pendingSwitch.activeRoomId, displayName.trim(), avatar, color);
        }
        setPendingSwitch(null);
    };

    return (
        <>
            <Row align="middle" gutter={[isNarrow ? 16 : 32, isNarrow ? 16 : 32]} justify="center">
                <Col lg={12} xl={11} xs={24}>
                    <Flex gap={24} vertical>
                        <Flex gap={8} vertical>
                            <Typography.Title
                                level={1}
                                style={
                                    isNarrow
                                        ? {
                                              fontSize: token.fontSizeHeading3,
                                              lineHeight: token.lineHeightHeading3,
                                          }
                                        : undefined
                                }
                            >
                                {t('app.title')}
                            </Typography.Title>
                            <Typography.Paragraph type="secondary">
                                {t('app.subtitle')}
                            </Typography.Paragraph>
                        </Flex>

                        {/* An illustration of the product, not a control: it is
                            hidden below lg so the form stays close to the hero on
                            a phone. */}
                        <Row>
                            <Col lg={24} xs={0}>
                                <Flex gap={24} vertical>
                                    <Flex gap={12} vertical>
                                        <Typography.Text type="secondary">
                                            {t('deck.aria.cards')}
                                        </Typography.Text>
                                        <DeckPreview values={SHOWCASE_CARDS} variant="large" />
                                    </Flex>

                                    <Flex gap={12} vertical>
                                        <Typography.Text strong>
                                            {t('home.how.title')}
                                        </Typography.Text>
                                        {HOW_IT_WORKS.map((key, index) => (
                                            <Flex align="flex-start" gap={8} key={key}>
                                                <Avatar
                                                    aria-hidden
                                                    size={24}
                                                    style={{
                                                        backgroundColor: token.colorPrimary,
                                                        color: token.colorWhite,
                                                        flex: '0 0 auto',
                                                    }}
                                                >
                                                    {index + 1}
                                                </Avatar>
                                                <Typography.Text>{t(key)}</Typography.Text>
                                            </Flex>
                                        ))}
                                    </Flex>
                                </Flex>
                            </Col>
                        </Row>
                    </Flex>
                </Col>

                <Col lg={12} md={16} sm={20} xl={10} xs={24}>
                    <Flex gap={16} vertical>
                        {error && (
                            <Alert closable={{ onClose: clearError }} title={error} type="error" />
                        )}

                        <Card styles={isNarrow ? { body: { padding: 16 } } : undefined}>
                            <Flex gap={isNarrow ? 12 : 16} vertical>
                                {/* Level 2 keeps the outline descending under the page h1
                                (Lighthouse heading-order); the size stays the compact
                                heading-5 token so the step label is unchanged. */}
                                <Typography.Title level={2} style={stepTitleStyle}>
                                    {t('home.profile')}
                                </Typography.Title>

                                {isProfileExpanded ? (
                                    <ParticipantProfile
                                        avatar={avatar}
                                        color={color}
                                        displayName={displayName}
                                        onAvatarChange={setAvatar}
                                        onColorChange={setColor}
                                        onDisplayNameChange={setDisplayName}
                                        onDone={() => {
                                            focusTargetRef.current = 'edit';
                                            setIsProfileExpanded(false);
                                        }}
                                    />
                                ) : (
                                    <ProfileSummary
                                        avatar={avatar}
                                        color={color}
                                        displayName={displayName}
                                        onEdit={() => {
                                            focusTargetRef.current = 'name';
                                            setIsProfileExpanded(true);
                                        }}
                                    />
                                )}

                                <Flex gap={4} vertical>
                                    <Typography.Title level={2} style={stepTitleStyle}>
                                        {t('home.entry')}
                                    </Typography.Title>
                                    {/* The live region is always mounted so the message
                                    that appears after the first render is announced;
                                    an empty region occupies no visual space. */}
                                    <Typography.Text
                                        aria-live="polite"
                                        role="status"
                                        type="secondary"
                                    >
                                        {isCheckingStoredRoom ? t('home.entry.checking') : ''}
                                    </Typography.Text>
                                </Flex>

                                <Tabs
                                    activeKey={activeTab}
                                    items={[
                                        {
                                            children: (
                                                <CreateSessionForm
                                                    disabled={!hasDisplayName}
                                                    loading={
                                                        isCheckingStoredRoom ||
                                                        pendingEntry === 'create'
                                                    }
                                                    onSubmit={handleCreate}
                                                />
                                            ),
                                            key: 'create',
                                            label: t('home.tab.create'),
                                        },
                                        {
                                            children: (
                                                <JoinSessionForm
                                                    initialRoomCode={roomCodeFromHash}
                                                    loading={
                                                        isCheckingStoredRoom ||
                                                        pendingEntry === 'join'
                                                    }
                                                    onSubmit={handleJoin}
                                                />
                                            ),
                                            key: 'join',
                                            label: t('home.tab.join'),
                                        },
                                    ]}
                                    onChange={setActiveTab}
                                />
                            </Flex>
                        </Card>
                    </Flex>
                </Col>
            </Row>
            <SessionSwitchModal
                activeRoomId={pendingSwitch?.activeRoomId ?? ''}
                onDismiss={() => {
                    setPendingSwitch(null);
                }}
                onProceed={handleProceed}
                onRejoin={handleRejoin}
                open={pendingSwitch !== null}
            />
        </>
    );
};
