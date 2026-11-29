import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { ParticipantProfile } from './participant-profile';

const renderProfile = () => {
    const props = {
        avatar: '🚀',
        color: '#6366f1',
        displayName: 'Alex',
        onAvatarChange: vi.fn(),
        onColorChange: vi.fn(),
        onDisplayNameChange: vi.fn(),
    };
    render(<ParticipantProfile {...props} />);
    return props;
};

describe('ParticipantProfile', () => {
    it('labels the player colour with a name instead of a hex code', () => {
        renderProfile();

        expect(screen.getByText('Player colour')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Select Indigo player colour' })).toHaveAttribute(
            'aria-pressed',
            'true'
        );
        expect(screen.getByRole('button', { name: 'Select Teal player colour' })).toHaveAttribute(
            'aria-pressed',
            'false'
        );
    });

    it('offers all eight colours with a translated name each', () => {
        renderProfile();

        const swatches = screen.getAllByRole('button', { name: /player colour$/ });
        expect(swatches).toHaveLength(8);
        swatches.forEach((swatch) => {
            expect(swatch.getAttribute('aria-label')).not.toMatch(/#[0-9a-f]{6}/i);
        });
    });

    it('reports the chosen colour', () => {
        const props = renderProfile();

        fireEvent.click(screen.getByRole('button', { name: 'Select Amber player colour' }));

        expect(props.onColorChange).toHaveBeenCalledWith('#f59e0b');
    });

    it('closes the picker through Done once a name is set', () => {
        const onDone = vi.fn();
        render(
            <ParticipantProfile
                avatar="🚀"
                color="#6366f1"
                displayName="Alex"
                onAvatarChange={vi.fn()}
                onColorChange={vi.fn()}
                onDisplayNameChange={vi.fn()}
                onDone={onDone}
            />
        );

        fireEvent.click(screen.getByRole('button', { name: 'Done' }));

        expect(onDone).toHaveBeenCalledOnce();
    });

    it('keeps Done disabled while the name is empty', () => {
        const onDone = vi.fn();
        render(
            <ParticipantProfile
                avatar="🚀"
                color="#6366f1"
                displayName="  "
                onAvatarChange={vi.fn()}
                onColorChange={vi.fn()}
                onDisplayNameChange={vi.fn()}
                onDone={onDone}
            />
        );

        expect(screen.getByRole('button', { name: 'Done' })).toBeDisabled();
    });
});
