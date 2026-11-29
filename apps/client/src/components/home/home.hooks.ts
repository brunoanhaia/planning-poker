import { useEffect, useState } from 'react';

/** Matches Ant Design's `xs` breakpoint: anything below `sm` (576 px). */
const NARROW_QUERY = '(max-width: 575px)';

/**
 * Whether the lobby is rendered on a narrow screen.
 *
 * The initial value is read synchronously so a phone never paints the wide
 * spacing for one frame, and the listener keeps it correct through a rotation
 * or a window resize.
 */
export const useIsNarrowLobby = (): boolean => {
    const [isNarrow, setIsNarrow] = useState(() => window.matchMedia(NARROW_QUERY).matches);

    useEffect(() => {
        const query = window.matchMedia(NARROW_QUERY);
        const update = (event: MediaQueryListEvent) => {
            setIsNarrow(event.matches);
        };

        query.addEventListener('change', update);
        return () => {
            query.removeEventListener('change', update);
        };
    }, []);

    return isNarrow;
};
