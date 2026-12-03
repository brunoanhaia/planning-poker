import { RoomState } from '@planitpoker/shared';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import * as SocketContextModule from '../../context/socket-context/use-socket';
import { createMockSocketValue } from '../../tests/socket-context.mock';
import { RoomSetup } from './room-setup';

const buildRoomState = (overrides: Partial<RoomState> = {}): RoomState => ({
    activeDeck: [1, 2, 3, 5, 8, 13, 21],
    autoReveal: false,
    createdAt: Date.now(),
    currentStoryIndex: 0,
    deckType: 'fibonacci',
    endedAt: null,
    hostId: 'user_1',
    id: 'ROOM01',
    isEnded: false,
    isLocked: false,
    participants: [],
    stories: [],
    timer: null,
    title: 'Sprint 42',
    votesRevealed: false,
    ...overrides,
});

/** Renders the setup screen against a mocked socket session. */
const renderSetup = () => render(<RoomSetup />);

/** Stages one story through the default single-story form. */
const stageStory = (title: string, description?: string) => {
    fireEvent.change(screen.getByLabelText('Story Title'), { target: { value: title } });
    if (description) {
        fireEvent.change(screen.getByLabelText('Description / Acceptance Criteria'), {
            target: { value: description },
        });
    }
    fireEvent.click(screen.getByRole('button', { name: 'Add Story' }));
};

/** Stages several stories through the bulk dialog. */
const stageStoriesInBulk = async (paste: string) => {
    fireEvent.click(screen.getByRole('button', { name: 'Add Several' }));
    fireEvent.change(screen.getByLabelText('User Stories (One per line)'), {
        target: { value: paste },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    // A successful submit closes the dialog; wait for its exit transition so the
    // page is no longer aria-hidden behind an open modal.
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
};

/** Submits a paste that stages nothing; the dialog stays open with the reason. */
const submitInvalidPaste = (paste: string) => {
    fireEvent.click(screen.getByRole('button', { name: 'Add Several' }));
    fireEvent.change(screen.getByLabelText('User Stories (One per line)'), {
        target: { value: paste },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
};

describe('RoomSetup', () => {
    it('renders the single-story form and leaves the room settings to the gear', () => {
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(
            createMockSocketValue({ roomState: buildRoomState() })
        );

        renderSetup();

        expect(screen.getByText('Stage your stories')).toBeInTheDocument();
        expect(screen.getByLabelText('Story Title')).toBeInTheDocument();
        expect(screen.getByLabelText('Description / Acceptance Criteria')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Add Story' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Start Estimating' })).toBeDisabled();

        // Title and deck are owned by the settings modal, not this screen.
        expect(screen.queryByLabelText('Room / Sprint Title')).not.toBeInTheDocument();
        expect(screen.queryByLabelText('Estimation Deck Type')).not.toBeInTheDocument();
    });

    it('stages one story at a time and removes it again', () => {
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(
            createMockSocketValue({ roomState: buildRoomState() })
        );

        renderSetup();
        stageStory('Checkout flow', 'Guest checkout works');

        expect(screen.getByText('Checkout flow')).toBeInTheDocument();
        expect(screen.getByText('Guest checkout works')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Start Estimating' })).toBeEnabled();
        // The form clears itself so the next story can be typed straight away.
        expect(screen.getByLabelText('Story Title')).toHaveValue('');

        fireEvent.click(screen.getByRole('button', { name: 'Remove Checkout flow' }));

        expect(screen.queryByText('Checkout flow')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Start Estimating' })).toBeDisabled();
    });

    it('stages several stories through the bulk dialog', async () => {
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(
            createMockSocketValue({ roomState: buildRoomState() })
        );

        renderSetup();
        await stageStoriesInBulk('Search ranking\nGuest checkout');

        expect(screen.getByText('Search ranking')).toBeInTheDocument();
        expect(screen.getByText('Guest checkout')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Start Estimating' })).toBeEnabled();
    });

    it('caps a bulk paste at the room capacity and warns when nothing parses', async () => {
        const stories = Array.from({ length: 199 }, (_, index) => ({
            id: `story_${index}`,
            rounds: [],
            status: 'estimating' as const,
            title: `Story ${index}`,
        }));
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(
            createMockSocketValue({ roomState: buildRoomState({ stories }) })
        );

        renderSetup();
        await stageStoriesInBulk('A\nB\nC');

        expect(screen.getByText('A')).toBeInTheDocument();
        expect(screen.queryByText('B')).not.toBeInTheDocument();
        expect(
            screen.getByText('The backlog holds at most 200 stories; 2 were skipped.')
        ).toBeInTheDocument();

        // A paste that yields no title keeps the dialog open with the reason.
        submitInvalidPaste(';;');

        expect(
            screen.getByText(
                'No story could be read. Give each line a title, as "Title; Description".'
            )
        ).toBeInTheDocument();
    });

    it('sends the staged stories and leaves title and deck to the settings modal', () => {
        const socket = createMockSocketValue({ roomState: buildRoomState() });
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(socket);

        renderSetup();
        stageStory('Checkout flow');

        fireEvent.click(screen.getByRole('button', { name: 'Start Estimating' }));

        expect(socket.bulkAddStories).toHaveBeenCalledWith([{ title: 'Checkout flow' }]);
        expect(socket.updateRoomTitle).not.toHaveBeenCalled();
        expect(socket.changeDeck).not.toHaveBeenCalled();
    });

    it('disables Start while the first dispatch is pending', () => {
        const socket = createMockSocketValue({ roomState: buildRoomState() });
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(socket);

        renderSetup();
        stageStory('Checkout flow');

        const start = screen.getByRole('button', { name: 'Start Estimating' });
        fireEvent.click(start);

        expect(start).toBeDisabled();
        fireEvent.click(start);
        expect(socket.bulkAddStories).toHaveBeenCalledTimes(1);
    });

    it('keeps Start disabled across a broadcast before the stories arrive', () => {
        const socket = createMockSocketValue({ roomState: buildRoomState() });
        const useSocket = vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(socket);
        const { rerender } = renderSetup();
        stageStory('Checkout flow');

        fireEvent.click(screen.getByRole('button', { name: 'Start Estimating' }));

        // A co-host renames the room, so a new room object arrives before the
        // stories do; the guard must survive it.
        useSocket.mockReturnValue({
            ...socket,
            roomState: buildRoomState({ title: 'Sprint 43' }),
        });
        rerender(<RoomSetup />);

        expect(screen.getByRole('button', { name: 'Start Estimating' })).toBeDisabled();
        fireEvent.click(screen.getByRole('button', { name: 'Start Estimating' }));
        expect(socket.bulkAddStories).toHaveBeenCalledTimes(1);
    });

    it('re-enables Start when the server rejects the dispatch', () => {
        const socket = createMockSocketValue({ roomState: buildRoomState() });
        const useSocket = vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(socket);
        const { rerender } = renderSetup();
        stageStory('Checkout flow');

        fireEvent.click(screen.getByRole('button', { name: 'Start Estimating' }));
        expect(screen.getByRole('button', { name: 'Start Estimating' })).toBeDisabled();

        useSocket.mockReturnValue({ ...socket, error: 'Rejected' });
        rerender(<RoomSetup />);

        expect(screen.getByRole('button', { name: 'Start Estimating' })).toBeEnabled();
    });

    it('shows the waiting state to a non-admin instead of the form', () => {
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(
            createMockSocketValue({
                isAdmin: false,
                isHost: false,
                roomState: buildRoomState(),
            })
        );

        renderSetup();

        expect(screen.getByText('Waiting for the host to set up the session')).toBeInTheDocument();
        expect(screen.queryByLabelText('Story Title')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Start Estimating' })).not.toBeInTheDocument();
    });
});
