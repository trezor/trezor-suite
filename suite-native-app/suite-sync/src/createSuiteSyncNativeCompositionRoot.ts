import {
    createConsole,
    createConsoleFormatter,
    createOwnerWebSocketTransport,
} from '@evolu/common';
import { createEvoluDeps, createRun } from '@evolu/react-native';
import { type Dispatch } from '@reduxjs/toolkit';

import { type EnsureDelegatedIdentityKeyDep } from '@suite-common/delegated-identity-key-types';
import { type PlatformEncryptionDep } from '@suite-common/platform-encryption';
import {
    type SuiteSyncAnalyticsDep,
    createSuiteSyncCompositionRoot,
} from '@suite-common/suite-sync';
import {
    createEvoluInstanceFactory,
    createEvoluStorageFactory,
    evoluCreateSuiteSyncOwner,
    subscribeEvoluErrors,
} from '@suite-common/suite-sync-evolu';
import { type SuiteSync } from '@suite-common/suite-sync-types';
import { type GetTrezorConnectPrivilegedDep } from '@trezor/connect';
import { type FetchDep } from '@trezor/type-utils';

type SuiteSyncNativeCompositionRootDeps = {
    getState: () => any;
    dispatch: Dispatch;
} & GetTrezorConnectPrivilegedDep &
    SuiteSyncAnalyticsDep &
    PlatformEncryptionDep &
    EnsureDelegatedIdentityKeyDep &
    FetchDep;

export const createSuiteSyncNativeCompositionRoot = (
    deps: SuiteSyncNativeCompositionRootDeps,
): SuiteSync => {
    const console = createConsole({
        level: 'warn',
        formatter: createConsoleFormatter()({ timestampFormat: 'absolute' }),
    });

    const evoluDeps = createEvoluDeps({ console });
    const run = createRun(evoluDeps);

    return createSuiteSyncCompositionRoot({
        ...deps,
        createSuiteStorage: createEvoluStorageFactory({
            evoluInstanceFactory: createEvoluInstanceFactory({ run }),
            createOwnerWebSocketTransport,
        }),
        createSuiteSyncOwner: evoluCreateSuiteSyncOwner,
        getIsTorEnabled: () => false,
        subscribeError: errorHandler => {
            subscribeEvoluErrors(evoluDeps, errorHandler);
        },
        // Todo: we need to reuse useSuiteSyncErrorHandler somehow, but we do not have showAlert here.
        suiteSyncUncontrolledErrorHandler: () => {},
        onStorageEnsured: () => {},
    });
};
