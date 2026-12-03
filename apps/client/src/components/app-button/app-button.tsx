import Button, { ButtonProps } from '@mui/material/Button';
import React from 'react';

/** The one height every button in the app renders at, in pixels. */
export const BUTTON_HEIGHT = 36;

/** The app's button: {@link Button} with the shared height pinned. */
export type AppButtonProps = ButtonProps;

/**
 * The single button every action in the app derives from.
 *
 * Buttons used to drift: one screen forced 44px, others relied on MUI's
 * variant paddings, and icon-carrying options grew their own boxes. The height
 * is pinned here — after any `sx` the caller passes, so it always wins — and
 * ESLint rejects raw `@mui/material/Button` imports outside this file, which
 * keeps a second button family from appearing.
 */
export const AppButton: React.FC<AppButtonProps> = ({ sx, ...other }) => (
    <Button
        sx={[...(Array.isArray(sx) ? sx : sx ? [sx] : []), { height: BUTTON_HEIGHT }]}
        {...other}
    />
);
