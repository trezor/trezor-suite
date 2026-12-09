import { type SuiteSyncUpdateError } from '@suite-common/suite-sync-storage';
import type { StaticSessionId } from '@trezor/connect';
import { type AccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type Result } from '@trezor/type-utils';

import { type WithSuiteSyncStorage } from './withSuiteSyncStorage';
import { type EnsureWalletSuiteSyncOnErrors } from '../storage/ensureWalletSuiteSyncOn';

export type UpdateAddressLabelParams = {
    deviceStaticSessionId: StaticSessionId;
    address: string;
    label: string | null;
    accountDescriptor: AccountDescriptor;
    networkSymbol: NetworkSymbol;
};

export type UpdateAddressLabel = (
    params: UpdateAddressLabelParams,
) => Promise<Result<void, EnsureWalletSuiteSyncOnErrors | SuiteSyncUpdateError>>;

export type UpdateAddressLabelDep = { updateAddressLabel: UpdateAddressLabel };

export const injectUpdateAddressLabel = (services: any): UpdateAddressLabelDep => ({
    updateAddressLabel: services.suiteSync.labeling.updateAddressLabel,
});

export type WriteAddressLabelParams = WithSuiteSyncStorage<UpdateAddressLabelParams>;

export type WriteAddressLabel = (
    params: WriteAddressLabelParams,
) => Result<void, SuiteSyncUpdateError>;

export type WriteAddressLabelDep = { writeAddressLabel: WriteAddressLabel };
