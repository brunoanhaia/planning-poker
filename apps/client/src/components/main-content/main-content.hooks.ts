import { useEffect } from 'react';

/**
 * Mirrors the active room in the address bar.
 *
 * Entering a room rewrites the URL to `#ROOMCODE` — the same form the invite
 * link uses — so the address can be copied or shared straight from the bar. A
 * fresh visit that opens such a link keeps it: the lobby prefills the join
 * form from the code, and rewriting it on mount would destroy the link the
 * recipient just followed.
 *
 * Only entering writes. Leaving is `leaveRoom`'s job, which clears the code
 * synchronously before the room state drops, while a room taken away (kicked,
 * superseded) deliberately keeps the code, so the lobby offers the join form
 * for that same room instead of the create tab.
 *
 * `replaceState`, not `pushState`: the app renders from its own state rather
 * than from the URL, so a history entry would change the address without
 * changing the screen, and the Back button would desync the two.
 *
 * @param roomId - The active room id, or `null` at the lobby.
 */
export const useRoomUrl = (roomId: null | string): void => {
    useEffect(() => {
        if (roomId && window.location.hash !== `#${roomId}`) {
            window.history.replaceState(null, '', `#${roomId}`);
        }
    }, [roomId]);
};
