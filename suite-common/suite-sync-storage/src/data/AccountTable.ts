import { type AccountDescriptor } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type Branded } from '@trezor/type-utils';

import { type SuiteSyncTable } from '../SuiteSyncTable';

export type SuiteSyncAccountId = string & Branded<'SuiteSyncAccountId'>;

export const createSuiteSyncAccountId = (
    accountDescriptor: AccountDescriptor,
    networkSymbol: NetworkSymbol,
) => `${accountDescriptor}-${networkSymbol}` as SuiteSyncAccountId;

export type SuiteSyncAccount = {
    id: SuiteSyncAccountId;
    accountDescriptor: AccountDescriptor;
    networkSymbol: NetworkSymbol;
    label: string | null;
    // Null for accounts stored before hiding existed, which counts as shown.
    isHidden: boolean | null;
};

export type AccountTable = SuiteSyncTable<SuiteSyncAccount>;
