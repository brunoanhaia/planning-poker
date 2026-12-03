import { CloseOutlined } from '@ant-design/icons';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import React from 'react';

import { useTranslation } from '../../i18n/use-translation';
import { AppButton } from '../app-button/app-button';

export interface SessionSwitchModalProps {
    /** Room this browser is still in, named in the copy and the rejoin action. */
    activeRoomId: string;
    /** Closes the modal without changing anything. */
    onDismiss: () => void;
    /** Ends the stored session and continues with the requested action. */
    onProceed: () => void;
    /** Opens the stored room instead of the requested one. */
    onRejoin: () => void;
    /** Whether the modal is visible. */
    open: boolean;
}

/**
 * Confirmation shown when a second room session would replace the open one.
 *
 * The dialog stays presentational: it never reads storage, so the lobby decides
 * which room is active and what each action does.
 */
export const SessionSwitchModal: React.FC<SessionSwitchModalProps> = ({
    activeRoomId,
    onDismiss,
    onProceed,
    onRejoin,
    open,
}) => {
    const { t } = useTranslation();

    return (
        <Dialog
            aria-labelledby="session-switch-title"
            fullWidth
            maxWidth="xs"
            onClose={onDismiss}
            open={open}
        >
            <DialogTitle
                id="session-switch-title"
                sx={{
                    alignItems: 'center',
                    display: 'flex',
                    gap: 1,
                    justifyContent: 'space-between',
                }}
            >
                {t('session.switch.title')}
                <IconButton aria-label={t('common.close')} onClick={onDismiss} size="small">
                    <CloseOutlined aria-hidden />
                </IconButton>
            </DialogTitle>
            <DialogContent>
                <DialogContentText>
                    {t('session.switch.body', { roomId: activeRoomId })}
                </DialogContentText>
            </DialogContent>
            <DialogActions>
                <AppButton onClick={onRejoin} variant="outlined">
                    {t('session.switch.rejoin', { roomId: activeRoomId })}
                </AppButton>
                <AppButton color="error" onClick={onProceed} variant="contained">
                    {t('session.switch.proceed')}
                </AppButton>
            </DialogActions>
        </Dialog>
    );
};
