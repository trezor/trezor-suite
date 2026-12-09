import { type AccountDescriptor } from '@trezor/network-module-suite-common-types';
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
};

export type AccountTable = SuiteSyncTable<SuiteSyncAccount>;
