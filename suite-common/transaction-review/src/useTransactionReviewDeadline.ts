import { useSelector } from 'react-redux';

import {
    selectTradingExchangeSelectedQuote,
    selectTradingExchangeSelectedQuoteTimestamp,
} from '@suite-common/trading';
import { type NetworkType } from '@suite-common/wallet-config';
import { type FormState } from '@suite-common/wallet-types';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import {
    type TransactionReviewDeadline,
    getTransactionReviewDeadline,
} from './transactionReviewDeadline';

type UseTransactionReviewDeadlineParams = {
    networkType: NetworkType | undefined;
    precomposedTx: GeneralPrecomposedTransactionFinal | undefined;
    precomposedForm: FormState | undefined;
};

/** When the transaction in review stops being valid: its provider's quote or its network's limit. */
export const useTransactionReviewDeadline = ({
    networkType,
    precomposedTx,
    precomposedForm,
}: UseTransactionReviewDeadlineParams): TransactionReviewDeadline => {
    const selectedQuote = useSelector(selectTradingExchangeSelectedQuote);
    const selectedQuoteTimestamp = useSelector(selectTradingExchangeSelectedQuoteTimestamp);

    return getTransactionReviewDeadline({
        networkType,
        createdTxTimestamp: precomposedTx?.createdTimestamp ?? 0,
        isExchange: precomposedForm?.trading?.activeSection === 'exchange',
        selectedQuote,
        selectedQuoteTimestamp,
    });
};
