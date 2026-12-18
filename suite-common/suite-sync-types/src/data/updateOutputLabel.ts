import { type SuiteSyncUpdateError } from '@suite-common/suite-sync-storage';
import { type TxTargetId } from '@suite-common/wallet-types';
import type { StaticSessionId } from '@trezor/connect';
import { type AccountDescriptor } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { type Result } from '@trezor/type-utils';

import { type WithSuiteSyncStorage } from './withSuiteSyncStorage';
import { type EnsureWalletSuiteSyncOnErrors } from '../storage/ensureWalletSuiteSyncOn';

export type UpdateOutputLabelParams = {
    deviceStaticSessionId: StaticSessionId;
    txId: string;
    txTargetId: TxTargetId;
    label: string | null;
    accountDescriptor: AccountDescriptor;
    networkSymbol: NetworkSymbol;
};

export type UpdateOutputLabel = (
    params: UpdateOutputLabelParams,
) => Promise<Result<void, EnsureWalletSuiteSyncOnErrors | SuiteSyncUpdateError>>;

export type UpdateOutputLabelDep = { updateOutputLabel: UpdateOutputLabel };

export const injectUpdateOutputLabel = (services: any): UpdateOutputLabelDep => ({
    updateOutputLabel: services.suiteSync.labeling.updateOutputLabel,
});

export type WriteOutputLabelParams = WithSuiteSyncStorage<UpdateOutputLabelParams>;

export type WriteOutputLabel = (
    params: WriteOutputLabelParams,
) => Result<void, SuiteSyncUpdateError>;

export type WriteOutputLabelDep = { writeOutputLabel: WriteOutputLabel };
