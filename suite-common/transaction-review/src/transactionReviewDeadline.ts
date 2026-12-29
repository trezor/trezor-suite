import { type ExchangeTrade } from 'invity-api';

import { getProviderTransactionDeadline } from '@suite-common/trading';
import { type NetworkType } from '@suite-common/wallet-config';
import { getTxValidityTimeoutInMs } from '@suite-common/wallet-utils';

export const hasTxValidityExpired = (deadline: number) => deadline <= Date.now();

type GetTransactionReviewDeadlineParams = {
    networkType: NetworkType | undefined;
    createdTxTimestamp: number;
    isExchange: boolean;
    selectedQuote: ExchangeTrade | undefined;
    selectedQuoteTimestamp: number | undefined;
};

export type TransactionReviewDeadline = {
    deadline: number;
    shouldCheckTxTimeValidity: boolean;
};

export const getTransactionReviewDeadline = ({
    networkType,
    createdTxTimestamp,
    isExchange,
    selectedQuote,
    selectedQuoteTimestamp,
}: GetTransactionReviewDeadlineParams): TransactionReviewDeadline => {
    const providerTransactionDeadline = isExchange
        ? getProviderTransactionDeadline({
              quote: selectedQuote,
              networkType,
              selectedQuoteTimestamp,
          })
        : undefined;

    if (providerTransactionDeadline !== undefined) {
        return { deadline: providerTransactionDeadline, shouldCheckTxTimeValidity: true };
    }

    const txValidityTimeoutMs = getTxValidityTimeoutInMs(networkType);

    return {
        deadline: createdTxTimestamp + txValidityTimeoutMs,
        shouldCheckTxTimeValidity: txValidityTimeoutMs > 0 && createdTxTimestamp !== 0,
    };
};
