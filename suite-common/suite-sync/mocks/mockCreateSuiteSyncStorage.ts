import {
    AccountTable,
    AddressTable,
    ContactAddressTable,
    ContactTable,
    InferSuiteSyncTableEntity,
    IssuedContactAddressTable,
    OutputTable,
    SuiteSyncStorage,
    SuiteSyncTable,
    WalletTable,
} from '@suite-common/suite-sync-storage';
import { createMockDeps, mockNotExpected } from '@trezor/dependency-injection';

const createSuiteSyncTableMock = <T extends SuiteSyncTable<any>>(methods?: Partial<T>) =>
    createMockDeps<SuiteSyncTable<InferSuiteSyncTableEntity<T>>>({
        subscribe: methods?.subscribe ?? mockNotExpected('subscribe'),
        update: methods?.update ?? mockNotExpected('update'),
    });

type CreateSuiteSyncStorageMockParams = {
    wallets?: Partial<WalletTable>;
    accounts?: Partial<AccountTable>;
    addresses?: Partial<AddressTable>;
    outputs?: Partial<OutputTable>;
    contacts?: Partial<ContactTable>;
    contactAddresses?: Partial<ContactAddressTable>;
    issuedContactAddresses?: Partial<IssuedContactAddressTable>;
    forceResync?: SuiteSyncStorage['forceResync'];
    disconnectRelay?: SuiteSyncStorage['disconnectRelay'];
    updateRelayUrl?: SuiteSyncStorage['updateRelayUrl'];
    dispose?: SuiteSyncStorage['dispose'];
};

export const createSuiteSyncStorageMock = (params: CreateSuiteSyncStorageMockParams = {}) =>
    ({
        data: {
            wallets: createSuiteSyncTableMock<WalletTable>(params.wallets),
            accounts: createSuiteSyncTableMock<AccountTable>(params.accounts),
            addresses: createSuiteSyncTableMock<AddressTable>(params.addresses),
            outputs: createSuiteSyncTableMock<OutputTable>(params.outputs),
            contacts: createSuiteSyncTableMock<ContactTable>(params.contacts),
            contactAddresses: createSuiteSyncTableMock<ContactAddressTable>(
                params.contactAddresses,
            ),
            issuedContactAddresses: createSuiteSyncTableMock<IssuedContactAddressTable>(
                params.issuedContactAddresses,
            ),
        },
        forceResync: params.forceResync ?? mockNotExpected('forceResync'),
        disconnectRelay: params.disconnectRelay ?? mockNotExpected('disconnectRelay'),
        dispose: params.dispose ?? mockNotExpected('dispose'),
        updateRelayUrl: params.updateRelayUrl ?? mockNotExpected('updateRelayUrl'),
    }) satisfies SuiteSyncStorage;
