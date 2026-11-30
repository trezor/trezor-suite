import { useCallback } from 'react';

import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import {
    type SignTransactionThunkParams,
    signTransactionThunk,
} from '#src/actions/wallet/stakeActions';

import { useStakingDeviceAction } from './useStakingDeviceAction';

type StakingTransaction = Pick<SignTransactionThunkParams, 'formValues' | 'transactionInfo'>;

type SignStakingTransactionParams = {
    getTransaction: () => StakingTransaction | Promise<StakingTransaction | undefined>;
    beforeDeviceCheck?: () => Promise<void>;
    beforeSigning?: () => void;
    onSuccess?: () => void | Promise<void>;
};

export const useSignStakingTransaction = (account: Account | undefined) => {
    const { dispatch } = useServices(injectDispatch);
    const runWithDevice = useStakingDeviceAction(account);

    return useCallback(
        async ({
            getTransaction,
            beforeDeviceCheck,
            beforeSigning,
            onSuccess,
        }: SignStakingTransactionParams) => {
            if (!account) return;

            await runWithDevice(
                async (device, transaction) => {
                    if (!transaction) return;

                    beforeSigning?.();
                    const result = await dispatch(
                        signTransactionThunk({
                            accountKey: account.key,
                            device,
                            ...transaction,
                        }),
                    );
                    if (result?.success) await onSuccess?.();
                },
                beforeDeviceCheck,
                getTransaction,
            );
        },
        [account, dispatch, runWithDevice],
    );
};
