import { AppName, String as EvoluString, NonNegativeInt, id } from '@evolu/common';

import { type WardStoreSchemaShape } from '@trezor/ward-core';

const WardLinkId = id('WardLinkId');
const WardAttestationId = id('WardAttestationId');

/**
 * wardd's store of a WARD owner, restated on Suite's Evolu. Replicas of one owner exchange rows by
 * these table and column names, wardd's own among them, so they never change.
 */
export const WardSchema = {
    wardLink: {
        id: WardLinkId,
        wardId: EvoluString,
        toCounter: NonNegativeInt,
        body: EvoluString,
    },
    wardAttestation: {
        id: WardAttestationId,
        wardId: EvoluString,
        toCounter: NonNegativeInt,
        body: EvoluString,
    },
} satisfies WardStoreSchemaShape;

/**
 * Names the WARD databases on this device, apart from Suite Sync's. Replication goes by owner and
 * table names, so it need not equal the app name wardd gives its own databases. A new version
 * starts a new database, as Suite Sync's does.
 */
export const WARD_APP_NAME = AppName.orThrow('trezor-ward-v1');
