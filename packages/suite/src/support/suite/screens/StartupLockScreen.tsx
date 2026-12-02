import { useState } from 'react';

import { IntlProvider, Translation } from '@suite/intl';
import { type QueryClientDep } from '@suite-common/react-query';
import { ReactQueryProvider } from '@suite-common/react-query/react';
import { Button, Row } from '@trezor/components';

import { LockCard } from '#src/components/suite/LockScreen/LockScreen';

import { ThemeProvider } from '../ThemeProvider';

type StartupLockScreenProps = QueryClientDep & {
    onUnlock: () => Promise<void>;
    onDeleteLocalData: () => void;
};

/** Shown before the storage loads, so its encrypted data is decrypted only after the user unlocks. */
export const StartupLockScreen = ({
    queryClient,
    onUnlock,
    onDeleteLocalData,
}: StartupLockScreenProps) => {
    const [isUnlocking, setIsUnlocking] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const unlock = async () => {
        setIsUnlocking(true);
        await onUnlock();
        setIsUnlocking(false);
    };

    const deleteLocalData = () => {
        setIsDeleting(true);
        onDeleteLocalData();
    };

    return (
        <ThemeProvider>
            {/* The messages of the language load through React Query. */}
            <ReactQueryProvider client={queryClient}>
                {/* The language setting is in the storage, which is not loaded yet. */}
                <IntlProvider locale="en-US" showTranslationKeys={false}>
                    <Row height="100%" width="100%" alignItems="center" justifyContent="center">
                        <LockCard
                            heading={<Translation id="TR_BIO_AUTH_LOCKED_HEADING" />}
                            description={<Translation id="TR_BIO_AUTH_LOCKED_TEXT_WEB" />}
                        >
                            <Button
                                width="100%"
                                intent="brand"
                                onClick={unlock}
                                isLoading={isUnlocking}
                                isDisabled={isDeleting}
                            >
                                <Translation id="TR_BIO_AUTH_UNLOCK" />
                            </Button>
                            <Button
                                width="100%"
                                intent="critical"
                                priority="secondary"
                                onClick={deleteLocalData}
                                isLoading={isDeleting}
                                isDisabled={isUnlocking}
                            >
                                <Translation id="TR_DELETE_LOCAL_DATA" />
                            </Button>
                        </LockCard>
                    </Row>
                </IntlProvider>
            </ReactQueryProvider>
        </ThemeProvider>
    );
};
