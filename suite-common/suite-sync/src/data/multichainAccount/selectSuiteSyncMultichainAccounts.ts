import { type SuiteSyncMultichainAccount } from '@suite-common/suite-sync-storage';
import { type WalletDescriptor } from '@trezor/device-utils';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';
import { typedObjectValues } from '@trezor/utils';

import { type SuiteSyncDataRootState } from '../suiteSyncDataReducer';
import { selectWalletById } from '../wallet/suiteSyncWalletSelectors';

const createMemoizedSelector = createWeakMapSelector.withTypes<SuiteSyncDataRootState>();

/** The synced choices for the multi-chain accounts of one wallet. */
export const selectSuiteSyncMultichainAccounts = createMemoizedSelector(
    [
        (state: SuiteSyncDataRootState, walletDescriptor: WalletDescriptor | null) =>
            selectWalletById(state, walletDescriptor),
    ],
    (wallet): readonly SuiteSyncMultichainAccount[] =>
        wallet?.multichainAccounts === undefined
            ? returnStableArrayIfEmpty<SuiteSyncMultichainAccount>()
            : typedObjectValues(wallet.multichainAccounts),
);
