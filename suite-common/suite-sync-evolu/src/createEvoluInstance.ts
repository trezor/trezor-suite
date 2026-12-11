import { AppName, type Evolu, type Run, createEvolu, getOrThrow } from '@evolu/common';
import { type EvoluDeps } from '@evolu/common/local-first';

import { type SuiteSyncOwner } from '@suite-common/suite-sync-storage';

import { createEvoluAppOwnerFromTrezorData } from './createEvoluAppOwnerFromTrezorData';
import { Schema } from './schema';

// This is a way how to force change of the SQL files. It was useful for development
// so not everybody had to delete SQLite file manually:
// See: https://www.evolu.dev/docs/faq#how-to-delete-opfs-sqlite-in-browser
const VERSION = 9;

/**
 * Suite Sync's Evolu app name. Evolu names each database `${appName}-<id>`, so the name tells
 * Suite Sync's databases from other databases on the same Evolu deps, such as WARD's.
 */
export const SUITE_SYNC_APP_NAME = `trezor-suite-v${VERSION}`;

export const isSuiteSyncDatabaseName = (name: string) => name.startsWith(`${SUITE_SYNC_APP_NAME}-`);

type CreateEvoluInstanceFactoryDeps = {
    run: Run<EvoluDeps>;
};

export type EvoluInstanceFactory = (params: {
    suiteSyncOwner: SuiteSyncOwner;
}) => Promise<Evolu<typeof Schema>>;

export type EvoluInstanceFactoryDep = {
    evoluInstanceFactory: EvoluInstanceFactory;
};

export const createEvoluInstanceFactory =
    (deps: CreateEvoluInstanceFactoryDeps): EvoluInstanceFactory =>
    async ({ suiteSyncOwner }) => {
        const owner = createEvoluAppOwnerFromTrezorData({ data: suiteSyncOwner.ownerSecret });

        if (!owner.ok) {
            console.error(owner.error);

            throw owner.error;
        }

        const appName = AppName.fromUnknown(SUITE_SYNC_APP_NAME);

        if (!appName.ok) {
            console.error(appName.error);

            throw appName.error;
        }

        return getOrThrow(
            await deps.run(
                createEvolu(Schema, {
                    appName: appName.value,
                    // Intentionally no transport, transport will be passed
                    // later on, so we can change the RelayUrl at any time.
                    transports: [],
                    appOwner: owner.value,
                }),
            ),
        );
    };
