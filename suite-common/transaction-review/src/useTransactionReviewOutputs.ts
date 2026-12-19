import { useSelector } from 'react-redux';

import { selectSelectedDevice } from '@suite-common/device';
import { useYieldVaultName } from '@suite-common/earn-stablecoin';
import { selectTradingExchangeSelectedQuoteSwapSlippage } from '@suite-common/trading';
import { selectYieldTxReview } from '@suite-common/wallet-core';
import {
    type Account,
    type FormState,
    type TransactionReviewOutput,
} from '@suite-common/wallet-types';
import {
    constructTransactionReviewOutputsOptional,
    getDecreaseOutputId,
} from '@suite-common/wallet-utils';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

type UseTransactionReviewOutputsParams = {
    account: Account | undefined;
    precomposedTx: GeneralPrecomposedTransactionFinal | undefined;
    precomposedForm: FormState | undefined;
};

/**
 * The rows of the review, one per screen the device confirms. Empty until the account, the device
 * and the composed transaction are all known.
 */
export const useTransactionReviewOutputs = ({
    account,
    precomposedTx,
    precomposedForm,
}: UseTransactionReviewOutputsParams): TransactionReviewOutput[] => {
    const device = useSelector(selectSelectedDevice);
    const swapSlippage = useSelector(selectTradingExchangeSelectedQuoteSwapSlippage);
    const { availableRewards } = useSelector(selectYieldTxReview);
    const vaultName = useYieldVaultName({ enabled: true, account, precomposedForm });

    return constructTransactionReviewOutputsOptional({
        account,
        decreaseOutputId: getDecreaseOutputId(precomposedTx, precomposedForm),
        device,
        availableRewards,
        precomposedForm,
        precomposedTx,
        vaultName,
        swapSlippage,
    });
};
