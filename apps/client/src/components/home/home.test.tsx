import { MAX_CUSTOM_DECK_SIZE, MAX_NAME_LENGTH } from '@planitpoker/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as SocketContextModule from '../../context/socket-context/use-socket';
import { createMockSocketValue } from '../../tests/socket-context.mock';
import { Home } from './home';

beforeEach(() => {
    window.localStorage.clear();
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe('Home room creation', () => {
    it('validates custom cards and forwards them to room creation', async () => {
        const socket = createMockSocketValue();
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(socket);
        const screen = render(<Home />);
        fireEvent.change(screen.getByLabelText(/Your Display Name/), {
            target: { value: ' Host ' },
        });
        fireEvent.change(screen.getByLabelText(/Session \/ Project Title/), {
            target: { value: ' Sprint ' },
        });
        fireEvent.mouseDown(screen.getByLabelText('Estimation Deck Type'));
        fireEvent.click(
            await screen.findByText('Custom Deck', { selector: '.ant-select-item-option-content' })
        );
        const cards = screen.getByLabelText('Comma-Separated Custom Cards');
        const submit = screen.getByRole('button', { name: /Enter Room/ });
        for (const value of [
            '',
            '1',
            '1, 01',
            '1, Infinity',
            `1, ${'x'.repeat(MAX_NAME_LENGTH + 1)}`,
            Array.from({ length: MAX_CUSTOM_DECK_SIZE + 1 }, (_, index) => index).join(','),
        ]) {
            fireEvent.change(cards, { target: { value } });
            fireEvent.click(submit);
            expect(screen.getByRole('alert')).toBeInTheDocument();
            expect(socket.createRoom).not.toHaveBeenCalled();
        }
        fireEvent.change(cards, { target: { value: ' 0, 1, ?, ☕ ' } });
        fireEvent.click(submit);
        expect(socket.createRoom).toHaveBeenCalledWith(
            'Host',
            expect.any(String),
            expect.any(String),
            'Sprint',
            'custom',
            [0, 1, '?', '☕']
        );
    });
});

describe('Home lobby steps', () => {
    it('names both numbered steps', () => {
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(createMockSocketValue());

        render(<Home />);

        expect(
            screen.getByRole('heading', { level: 2, name: '1. Your Profile' })
        ).toBeInTheDocument();
        expect(
            screen.getByRole('heading', { level: 2, name: '2. Create or Join a Room' })
        ).toBeInTheDocument();
    });

    it('says what the stored-room preflight is checking', () => {
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(
            createMockSocketValue({ storedRoomStatus: 'checking' })
        );

        render(<Home />);

        expect(screen.getByRole('status')).toHaveTextContent('Checking your previous session…');
    });

    it('keeps the preflight live region mounted and empty once the check settles', () => {
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(
            createMockSocketValue({ storedRoomStatus: 'none' })
        );

        render(<Home />);

        expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('explains the three-step flow beside the form', () => {
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(createMockSocketValue());

        render(<Home />);

        expect(screen.getByText('How it works')).toBeInTheDocument();
        expect(screen.getByText('Create a room and share the link.')).toBeInTheDocument();
        expect(
            screen.getByText('Vote together; cards stay hidden until the reveal.')
        ).toBeInTheDocument();
        expect(
            screen.getByText('Accept the score and move to the next story.')
        ).toBeInTheDocument();
    });
});

describe('Home remembered profile', () => {
    it('opens the full picker on a first visit', () => {
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(createMockSocketValue());

        render(<Home />);

        expect(screen.getByLabelText(/Your Display Name/)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Edit profile' })).not.toBeInTheDocument();
    });

    it('starts compact for a returning visitor and reopens on Edit', () => {
        window.localStorage.setItem('planit_name', 'Alex');
        vi.spyOn(SocketContextModule, 'useSocket').mockReturnValue(createMockSocketValue());

        render(<Home />);

        expect(screen.getByRole('group', { name: 'Playing as Alex' })).toBeInTheDocument();
        expect(screen.queryByLabelText(/Your Display Name/)).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }));
        expect(screen.getByLabelText(/Your Display Name/)).toHaveValue('Alex');
        expect(screen.getByLabelText(/Your Display Name/)).toHaveFocus();

        fireEvent.click(screen.getByRole('button', { name: 'Done' }));
        expect(screen.getByRole('group', { name: 'Playing as Alex' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Edit profile' })).toHaveFocus();
    });
});
