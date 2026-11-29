import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { ProfileSummary } from './profile-summary';

describe('ProfileSummary', () => {
    it('shows the remembered identity and reopens the picker', () => {
        const onEdit = vi.fn();
        render(<ProfileSummary avatar="🚀" color="#6366f1" displayName="Alex" onEdit={onEdit} />);

        expect(screen.getByRole('group', { name: 'Playing as Alex' })).toBeInTheDocument();
        expect(screen.getByText('Alex')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }));

        expect(onEdit).toHaveBeenCalledOnce();
    });
});
