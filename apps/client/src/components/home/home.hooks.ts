import { useSyncExternalStore } from 'react';

/** Matches Ant Design's `xs` breakpoint: anything below `sm` (576 px). */
const NARROW_QUERY = '(max-width: 575px)';

/** Subscribes to the viewport crossing the narrow breakpoint. */
const subscribe = (onChange: () => void): (() => void) => {
    const query = window.matchMedia(NARROW_QUERY);
    query.addEventListener('change', onChange);
    return () => {
        query.removeEventListener('change', onChange);
    };
};

/** Reads the current viewport, so a change between render and subscribe is seen. */
const getSnapshot = (): boolean => window.matchMedia(NARROW_QUERY).matches;

/** The client has no server render; the wide lobby is the safe default. */
const getServerSnapshot = (): boolean => false;

/**
 * Whether the lobby is rendered on a narrow screen.
 *
 * `useSyncExternalStore` subscribes to the media query and re-reads it after the
 * subscription, so a rotation that lands between the render and the listener
 * cannot leave the lobby on a stale breakpoint.
 */
export const useIsNarrowLobby = (): boolean =>
    useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
