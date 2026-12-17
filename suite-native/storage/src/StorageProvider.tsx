import { type ReactNode, useEffect } from 'react';
import { AppState } from 'react-native';

import { type Persistor } from 'redux-persist/es/types';
import { PersistGate } from 'redux-persist/integration/react';

import { StorageContext } from './contexts';

type StorageProviderProps = {
    persistor: Persistor;
    children: ReactNode;
};

export const StorageProvider = ({ children, persistor }: StorageProviderProps) => {
    // Throttled persistors may hold unsaved updates when the OS suspends or kills the app;
    // iOS can also terminate from the app switcher in 'inactive' without reaching 'background'.
    useEffect(() => {
        const subscription = AppState.addEventListener('change', nextAppState => {
            if (nextAppState === 'background' || nextAppState === 'inactive') {
                void persistor.flush();
            }
        });

        return () => subscription.remove();
    }, [persistor]);

    return (
        <StorageContext.Provider value={persistor}>
            <PersistGate loading={null} persistor={persistor}>
                {children}
            </PersistGate>
        </StorageContext.Provider>
    );
};
