import { type SuiteSyncAccount } from '@suite-common/suite-sync-storage';
import { type AccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

export const findSuiteSyncAccountLabel = (params: {
    accounts: SuiteSyncAccount[];
    accountDescriptor: AccountDescriptor;
    networkSymbol: NetworkSymbol;
}) =>
    params.accounts.find(
        account =>
            account.accountDescriptor === params.accountDescriptor &&
            account.networkSymbol === params.networkSymbol,
    );
