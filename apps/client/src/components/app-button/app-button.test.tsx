import { render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';

import { AppButton, BUTTON_HEIGHT } from './app-button';

describe('AppButton', () => {
    it('pins the shared height over the variant padding', () => {
        render(<AppButton>Label</AppButton>);

        expect(screen.getByRole('button')).toHaveStyle({ height: `${BUTTON_HEIGHT}px` });
    });

    it('keeps the pinned height over whatever sx the caller passes', () => {
        render(
            <AppButton sx={{ height: 64, overflow: 'hidden' }} variant="outlined">
                Label
            </AppButton>
        );

        expect(screen.getByRole('button')).toHaveStyle({
            height: `${BUTTON_HEIGHT}px`,
            overflow: 'hidden',
        });
    });

    it('keeps the label on one line so it cannot outgrow the pinned height', () => {
        render(<AppButton>View Session Summary</AppButton>);

        expect(screen.getByRole('button')).toHaveStyle({ whiteSpace: 'nowrap' });
    });
});
