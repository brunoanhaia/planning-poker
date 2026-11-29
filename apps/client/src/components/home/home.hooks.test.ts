import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useIsNarrowLobby } from './home.hooks';

afterEach(() => {
    vi.restoreAllMocks();
});

describe('useIsNarrowLobby', () => {
    it('adopts the viewport measured when the listener is attached', () => {
        let calls = 0;
        vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
            calls += 1;
            return {
                matches: calls > 1,
                media: query,
                onchange: null,
                addEventListener: vi.fn(),
                removeEventListener: vi.fn(),
                addListener: vi.fn(),
                removeListener: vi.fn(),
                dispatchEvent: vi.fn(),
            } as unknown as MediaQueryList;
        });

        const { result } = renderHook(() => useIsNarrowLobby());

        expect(result.current).toBe(true);
    });
});
