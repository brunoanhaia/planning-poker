import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import React, { useState } from 'react';

import { useTranslation } from '../../i18n/use-translation';

/** Exact length of a room code, and therefore of the join deep link. */
const ROOM_CODE_LENGTH = 8;

export interface JoinSessionFormProps {
    /** Pre-fills the field from a `#ABC123` deep link. */
    initialRoomCode: string;
    /** Shows the pending-transport spinner while the join request is queued or in flight. */
    loading?: boolean;
    /** Called with the uppercase room code once a session is joined. */
    onSubmit: (roomCode: string) => void;
}

/**
 * Step 2 of the "join a room" flow: nothing but the eight character room code.
 */
export const JoinSessionForm: React.FC<JoinSessionFormProps> = ({
    initialRoomCode,
    loading = false,
    onSubmit,
}) => {
    const { t } = useTranslation();
    const [roomCode, setRoomCode] = useState(initialRoomCode);

    const isComplete = roomCode.trim().length === ROOM_CODE_LENGTH;

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        onSubmit(roomCode.trim().toUpperCase());
    };

    return (
        <form onSubmit={handleSubmit}>
            <Stack spacing={1.5}>
                <Stack spacing={0.5}>
                    <label htmlFor="join-session-room-code">
                        {t('join.code', { length: ROOM_CODE_LENGTH })}
                    </label>
                    <TextField
                        id="join-session-room-code"
                        onChange={(event) => setRoomCode(event.target.value.toUpperCase())}
                        placeholder={t('join.placeholder')}
                        size="small"
                        slotProps={{
                            htmlInput: {
                                autoCapitalize: 'characters',
                                autoComplete: 'off',
                                maxLength: ROOM_CODE_LENGTH,
                                spellCheck: false,
                            },
                        }}
                        value={roomCode}
                    />
                </Stack>

                <Button
                    disabled={!isComplete}
                    fullWidth
                    loading={loading}
                    size="large"
                    type="submit"
                    variant="contained"
                >
                    {t('join.submit')}
                </Button>
            </Stack>
        </form>
    );
};
