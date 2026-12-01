import { DECK_TYPES } from '@planitpoker/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { DeckSelect, DeckSelectProps } from './deck-select';

/** Renders the fully controlled picker and returns the callback spies. */
const renderSelect = (overrides?: Partial<DeckSelectProps>): DeckSelectProps => {
    const props: DeckSelectProps = {
        customDeck: '',
        customDeckError: null,
        customDeckId: 'test-custom-deck',
        customLabel: 'Comma-Separated Custom Cards',
        deckId: 'test-deck',
        deckType: 'fibonacci',
        label: 'Deck',
        onCustomDeckChange: vi.fn(),
        onDeckTypeChange: vi.fn(),
        ...overrides,
    };

    render(<DeckSelect {...props} />);

    return props;
};

describe('DeckSelect', () => {
    it('labels the picker and exposes every deck as an option', () => {
        const props = renderSelect();

        const combobox = screen.getByRole('combobox', { name: 'Deck' });

        expect(combobox).toHaveAttribute('id', 'test-deck');
        expect(document.querySelectorAll('#test-deck')).toHaveLength(1);

        fireEvent.mouseDown(combobox);

        expect(screen.getAllByRole('option')).toHaveLength(DECK_TYPES.length);

        fireEvent.click(screen.getByRole('option', { name: 'Powers of 2' }));

        expect(props.onDeckTypeChange).toHaveBeenCalledWith('powers_of_2');
    });

    it('reveals the custom-cards field and focuses the invalid value', () => {
        renderSelect({
            customDeck: 'x, x',
            customDeckError: 'Cards must be unique',
            deckType: 'custom',
        });

        const input = screen.getByLabelText('Comma-Separated Custom Cards');

        expect(input).toHaveFocus();
        expect(input).toHaveAttribute('aria-describedby', 'test-custom-deck-error');
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByRole('alert')).toHaveTextContent('Cards must be unique');
    });

    it('keeps the custom-cards field hidden for a preset deck', () => {
        renderSelect();

        expect(screen.queryByLabelText('Comma-Separated Custom Cards')).not.toBeInTheDocument();
    });
});
