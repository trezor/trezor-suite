import { useQuery } from '@suite-common/react-query';
import { selectConvertedNetworkFeeInfo } from '@suite-common/wallet-core';
import {
    type Account,
    type WalletAccountTransactionWithRequiredRbfParams,
} from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { suiteQueryKeys } from '#src/constants/suite/queryKeys';
import { useSelector } from '#src/hooks/suite/useSelector';

interface UseEthereumCancelTxComposeParams {
    account: Account;
    tx: WalletAccountTransactionWithRequiredRbfParams;
}

export const useEthereumCancelTxCompose = ({ account, tx }: UseEthereumCancelTxComposeParams) => {
    const deps = useServices(injectDispatch);
    const feeInfo = useSelector(state => selectConvertedNetworkFeeInfo(state, account.symbol));

    // feeInfo stays out of the key: recomposition is driven by refetches.
    const { data, error, isLoading } = useQuery({
        ...suiteQueryKeys.composeEvmCancelTx(account, tx, deps),
        enabled: !!feeInfo && tx.rbfParams?.type === 'ethereum',
    });

    return {
        composedCancelTx: data?.composedCancelTx ?? null,
        cancelFormState: data?.cancelFormState ?? null,
        error: error?.message ?? null,
        isComposing: isLoading,
    };
};
