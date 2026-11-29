import { render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';

import { DeckPreview } from './deck-preview';

describe('DeckPreview', () => {
    it('renders every card inside the labelled list', () => {
        render(<DeckPreview values={[1, 2, '?', '☕']} />);

        expect(screen.getByRole('list', { name: 'Estimation cards' })).toBeInTheDocument();
        expect(screen.getAllByRole('listitem')).toHaveLength(4);
        expect(screen.getByText('☕')).toBeInTheDocument();
    });
});
