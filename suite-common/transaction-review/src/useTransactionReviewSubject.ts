import { useSelector } from 'react-redux';

import { selectSelectedDevice } from '@suite-common/device';
import { useYieldVaultName } from '@suite-common/earn-stablecoin';
import { selectTradingExchangeSelectedQuoteSwapSlippage } from '@suite-common/trading';
import { selectYieldTxReview } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { constructTransactionReviewOutputs, getDecreaseOutputId } from '@suite-common/wallet-utils';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import {
    type GetTransactionReviewSubjectParams,
    type TransactionReviewSubject,
    getTransactionReviewSubject,
} from './transactionReviewSubject';

type UseTransactionReviewSubjectParams = Pick<
    GetTransactionReviewSubjectParams,
    'ethereumNonce' | 'afterSigning'
> & {
    account: Account | undefined;
    precomposedTx: GeneralPrecomposedTransactionFinal | undefined;
    precomposedForm: GetTransactionReviewSubjectParams['precomposedForm'] | undefined;
};

/**
 * Describes the transaction a source asks to review, with the rows the device will confirm.
 * `undefined` until the account, the device and the transaction are all known.
 */
export const useTransactionReviewSubject = ({
    account,
    precomposedTx,
    precomposedForm,
    ethereumNonce,
    afterSigning,
}: UseTransactionReviewSubjectParams): TransactionReviewSubject | undefined => {
    const device = useSelector(selectSelectedDevice);
    const swapSlippage = useSelector(selectTradingExchangeSelectedQuoteSwapSlippage);
    const { availableRewards } = useSelector(selectYieldTxReview);
    const vaultName = useYieldVaultName({ enabled: true, account, precomposedForm });

    if (!account || !device || !precomposedTx || !precomposedForm) {
        return undefined;
    }

    return getTransactionReviewSubject({
        account,
        device,
        precomposedTx,
        precomposedForm,
        ethereumNonce,
        afterSigning,
        rows: constructTransactionReviewOutputs({
            account,
            decreaseOutputId: getDecreaseOutputId(precomposedTx, precomposedForm),
            device,
            availableRewards,
            precomposedForm,
            precomposedTx,
            vaultName,
            swapSlippage,
        }),
    });
};
