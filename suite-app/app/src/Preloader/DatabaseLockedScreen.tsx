import { useState } from 'react';

import { Translation } from '@suite/intl';
import { injectReloadApp } from '@suite-common/suite-types';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { LockScreen, resetSuiteAppThunk } from '@trezor/suite';

export const DatabaseLockedScreen = () => {
    const { dispatch, reloadApp } = useServices(injectDispatch, injectReloadApp);
    const [isDeleting, setIsDeleting] = useState(false);

    const deleteLocalData = () => {
        setIsDeleting(true);
        dispatch(resetSuiteAppThunk());
    };

    return (
        <LockScreen
            heading={<Translation id="TR_DATABASE_LOCKED" />}
            description={<Translation id="TR_DATABASE_LOCKED_DESCRIPTION" />}
        >
            {/* Loading the storage again asks the passkey or keychain again. */}
            <Button width="100%" intent="brand" onClick={reloadApp} isDisabled={isDeleting}>
                <Translation id="TR_BIO_AUTH_UNLOCK" />
            </Button>
            <Button
                width="100%"
                intent="critical"
                priority="secondary"
                onClick={deleteLocalData}
                isLoading={isDeleting}
            >
                <Translation id="TR_DELETE_LOCAL_DATA" />
            </Button>
        </LockScreen>
    );
};
