import { useState } from 'react';

import { type Root } from 'react-dom/client';

import { IntlProvider, Translation } from '@suite/intl';
import { type QueryClientDep } from '@suite-common/react-query';
import { ReactQueryProvider } from '@suite-common/react-query/react';
import { Button, Row } from '@trezor/components';

import { getLockedTextId } from '#src/components/suite/BioAuthGuard/BioAuthGuard';
import { LockCard } from '#src/components/suite/LockScreen/LockScreen';
import { type BioAuthDep } from '#src/support/bioAuth/bioAuth';

import { ThemeProvider } from '../ThemeProvider';

type StartupLockScreenProps = QueryClientDep & {
    onUnlock: () => Promise<void>;
    onDeleteLocalData: () => void;
};

/** Shown before the storage loads, so its encrypted data is decrypted only after the user unlocks. */
const StartupLockScreen = ({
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
                            description={<Translation id={getLockedTextId()} />}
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

type WaitForStartupUnlockParams = BioAuthDep &
    QueryClientDep & {
        root: Root;
        onDeleteLocalData: () => void;
    };

/**
 * With the app lock on, the storage may hold data encrypted with the passkey. The user unlocks
 * before the storage loads, so no prompt shows up without a screen telling what it is for.
 */
export const waitForStartupUnlock = async ({
    root,
    bioAuth,
    queryClient,
    onDeleteLocalData,
}: WaitForStartupUnlockParams) => {
    await bioAuth.start();
    if (!bioAuth.isEnabled()) return;

    await new Promise<void>(resolve => {
        root.render(
            <StartupLockScreen
                queryClient={queryClient}
                onUnlock={async () => {
                    const result = await bioAuth.validate({ message: '' });
                    if (result.success) {
                        resolve();
                    }
                }}
                onDeleteLocalData={onDeleteLocalData}
            />,
        );
    });
};
