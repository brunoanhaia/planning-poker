import { CssBaseline } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import React, { useEffect, useMemo, useState } from 'react';

import { MainContent } from '../components/main-content/main-content';
import { SocketProvider } from '../context/socket-context/socket-provider';
import { I18nProvider } from '../i18n';
import { ColorMode, createAppTheme, readStoredColorMode, storeColorMode } from '../theme/theme';

/**
 * The application root.
 *
 * Owns the design-token scheme and mounts the MUI theme; the socket session
 * sits inside it so any error it reports is already translated.
 */
export const App: React.FC = () => {
    const [colorMode, setColorMode] = useState<ColorMode>(readStoredColorMode);

    // The updater itself stays pure: persisting happens once per committed
    // change, which also survives StrictMode's double invocation.
    useEffect(() => {
        storeColorMode(colorMode);
    }, [colorMode]);

    const toggleColorMode = () => {
        setColorMode((previous) => (previous === 'dark' ? 'light' : 'dark'));
    };

    const theme = useMemo(() => createAppTheme(colorMode), [colorMode]);

    return (
        <I18nProvider>
            <ThemeProvider theme={theme}>
                <CssBaseline />
                <SocketProvider>
                    <MainContent colorMode={colorMode} onToggleColorMode={toggleColorMode} />
                </SocketProvider>
            </ThemeProvider>
        </I18nProvider>
    );
};

export default App;
