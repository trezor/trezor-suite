import { type Account } from '@suite-common/wallet-types';
import TrezorConnect from '@trezor/connect';
import { type PrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { TRON_DUMMY_BLOCK_HASH, TRON_DUMMY_BLOCK_HEIGHT } from '@trezor/network-tron/constants';
import { createThunk } from '@trezor/redux-utils';

import { buildClaimContract } from './claimContract';
import { composeTronStakingFeeLevels } from '../../shared/composeTronStakingFeeLevels';
import { TRON_STAKE_MODULE } from '../../shared/constants';
import { type TronStakeError } from '../../tronStakingTypes';

export interface ClaimThunkArguments {
    account: Account;
}

export const composeTronClaimFeeLevelsThunk = createThunk<
    PrecomposedLevels,
    ClaimThunkArguments,
    { rejectValue: TronStakeError }
>(
    `${TRON_STAKE_MODULE}/composeTronClaimFeeLevelsThunk`,
    async ({ account }, { rejectWithValue }) => {
        if (account.networkType !== 'tron') {
            return rejectWithValue({ kind: 'compose-failed', message: 'Invalid network type.' });
        }

        const contract = buildClaimContract(account);

        if (!contract) {
            return rejectWithValue({ kind: 'compose-failed', message: 'Invalid owner address.' });
        }

        const estimate = await TrezorConnect.tronComposeTransaction({
            contract,
            blockHash: TRON_DUMMY_BLOCK_HASH,
            blockHeight: TRON_DUMMY_BLOCK_HEIGHT,
        });

        if (!estimate.success) {
            return rejectWithValue({ kind: 'compose-failed', message: estimate.error.message });
        }

        return composeTronStakingFeeLevels({ account, bytes: estimate.payload.bandwidth });
    },
);
