import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import React, { useState } from 'react';

import { useTranslation } from '../../i18n/use-translation';
import { AppButton } from '../app-button/app-button';

/** Feedback shown inside the dialog after a submit that staged nothing. */
export interface AddStoriesNotice {
    kind: 'success' | 'warning';
    message: string;
}

export interface AddStoriesModalProps {
    /** Result of the last submit, shown inside the dialog. */
    notice: AddStoriesNotice | null;
    /** Stages the pasted lines and returns how many were accepted. */
    onAdd: (text: string) => number;
    /** Closes the dialog. */
    onClose: () => void;
    /** Whether the dialog is visible. */
    open: boolean;
}

/**
 * Bulk story entry for the setup screen.
 *
 * The setup screen keeps one entry point: this dialog, where each line is a
 * story and an optional `;` or `|` separates the title from the description.
 * A submit only closes when at least one story was staged; a paste that yields
 * nothing keeps the dialog open with the reason so it can be corrected.
 */
export const AddStoriesModal: React.FC<AddStoriesModalProps> = ({
    notice,
    onAdd,
    onClose,
    open,
}) => {
    const { t } = useTranslation();
    const [text, setText] = useState('');

    // Closing clears the paste, so reopening starts empty; a failed submit
    // keeps the dialog open (and the text) for correction.
    const close = (): void => {
        setText('');
        onClose();
    };

    const submit = (): void => {
        if (onAdd(text) > 0) {
            close();
        }
    };

    return (
        <Dialog
            aria-labelledby="add-stories-title"
            fullWidth
            maxWidth="sm"
            onClose={close}
            open={open}
        >
            <DialogTitle id="add-stories-title">{t('setup.bulk.title')}</DialogTitle>
            <DialogContent>
                <Stack spacing={1.5}>
                    <Typography color="text.secondary">{t('backlog.import.hint')}</Typography>
                    <TextField
                        autoFocus
                        fullWidth
                        id="setup-bulk-stories"
                        label={t('setup.bulk.label')}
                        multiline
                        onChange={(event) => setText(event.target.value)}
                        placeholder={t('backlog.import.placeholder')}
                        rows={6}
                        sx={{ mt: 1 }}
                        value={text}
                    />
                    {notice && <Alert severity={notice.kind}>{notice.message}</Alert>}
                </Stack>
            </DialogContent>
            <DialogActions>
                <AppButton onClick={close} variant="outlined">
                    {t('common.cancel')}
                </AppButton>
                <AppButton disabled={!text.trim()} onClick={submit} variant="contained">
                    {t('setup.bulk.confirm')}
                </AppButton>
            </DialogActions>
        </Dialog>
    );
};
