import { type Evolu, RelayUrlFromString, type createOwnerWebSocketTransport } from '@evolu/common';

import { type CreateSuiteStorage, type SuiteSyncStorage } from '@suite-common/suite-sync-storage';
import { type Result, ok } from '@trezor/type-utils';

import { type EvoluInstanceFactoryDep } from './createEvoluInstance';
import { type AccountTableSchema, EvoluAccountTable } from './data/accountTable';
import { AddressEvoluTable, type AddressTableSchema } from './data/addressTable';
import {
    ContactAddressEvoluTable,
    type ContactAddressTableSchema,
} from './data/contactAddressTable';
import { ContactEvoluTable, type ContactTableSchema } from './data/contactTable';
import {
    IssuedContactAddressEvoluTable,
    type IssuedContactAddressTableSchema,
} from './data/issuedContactAddressTable';
import { OutputEvoluTable, type OutputTableSchema } from './data/outputTable';
import { EvoluWalletTable, type WalletTableSchema } from './data/walletTable';

export type CreateOwnerWebSocketTransport = typeof createOwnerWebSocketTransport;

export type CreateOwnerWebSocketTransportDep = {
    createOwnerWebSocketTransport: CreateOwnerWebSocketTransport;
};

export type CreateEvoluStorageFactoryDeps = EvoluInstanceFactoryDep &
    CreateOwnerWebSocketTransportDep;

export type EvoluStorageFactory = CreateSuiteStorage;

/**
 * The ws(s) URL a client connects to a relay at. Suite keeps relay URLs as http(s), the scheme the
 * relay also serves.
 */
export const toRelayWebSocketUrl = (url: string) => url.trim().replace(/^http(s?):/i, 'ws$1:');

const toRelayUrl = (url: string) => RelayUrlFromString.fromUnknown(toRelayWebSocketUrl(url));

/**
 * This is intended as Wrapper around Evolu. In case we need to change Evolu for
 * something else, this is the Public API for the rest of the Suite ecosystem.
 */
export const createEvoluStorageFactory =
    (deps: CreateEvoluStorageFactoryDeps): EvoluStorageFactory =>
    async ({ suiteSyncOwner }): Promise<Result<SuiteSyncStorage>> => {
        const evolu = await deps.evoluInstanceFactory({ suiteSyncOwner });
        const owner = await evolu.appOwner;
        let isRelayConnected = false;
        /**
         * Dispose function of the connected owner. When owner is changed
         * (for example for RelayUrl change, this needs to be called).
         * @private
         */
        let unuseOwner = () => {};

        const disconnectRelay = () => {
            unuseOwner();
            unuseOwner = () => {};
            isRelayConnected = false;

            return Promise.resolve();
        };

        const forceResync = () => {
            if (isRelayConnected) {
                // A new sync round reconciles again, including previously rejected writes.
                evolu.requestSync(owner.id);
            }

            return Promise.resolve();
        };

        // Synchronous, so no other relay update can run between the disconnect and the reconnect.
        const updateRelayUrl = (url: string) => {
            disconnectRelay();

            const relayUrl = toRelayUrl(url);

            // An invalid relay URL can never connect, so the owner stays disconnected.
            if (relayUrl.ok) {
                unuseOwner = evolu.useOwner(owner, {
                    transports: [
                        deps.createOwnerWebSocketTransport({
                            url: relayUrl.value,
                            ownerId: owner.id,
                        }),
                    ],
                });
                isRelayConnected = true;
            }

            return Promise.resolve();
        };

        return ok({
            data: {
                accounts: new EvoluAccountTable(
                    evolu as unknown as Evolu<typeof AccountTableSchema>,
                ),
                wallets: new EvoluWalletTable(evolu as unknown as Evolu<typeof WalletTableSchema>),
                outputs: new OutputEvoluTable(evolu as unknown as Evolu<typeof OutputTableSchema>),
                addresses: new AddressEvoluTable(
                    evolu as unknown as Evolu<typeof AddressTableSchema>,
                ),
                contacts: new ContactEvoluTable(
                    evolu as unknown as Evolu<typeof ContactTableSchema>,
                ),
                contactAddresses: new ContactAddressEvoluTable(
                    evolu as unknown as Evolu<typeof ContactAddressTableSchema>,
                ),
                issuedContactAddresses: new IssuedContactAddressEvoluTable(
                    evolu as unknown as Evolu<typeof IssuedContactAddressTableSchema>,
                ),
            },

            updateRelayUrl,
            forceResync,
            disconnectRelay,
            dispose: async () => {
                disconnectRelay();
                await evolu[Symbol.asyncDispose]();
            },
        });
    };
