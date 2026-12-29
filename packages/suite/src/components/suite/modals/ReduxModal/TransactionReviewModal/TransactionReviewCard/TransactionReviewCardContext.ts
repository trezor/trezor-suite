import { createContext, useContext } from 'react';

import { type TransactionReviewRowState } from '@suite-common/transaction-review';
import { type NetworkSymbol } from '@trezor/network-module-types';

type TransactionReviewCardContextValue = {
    state: TransactionReviewRowState;
    networkSymbol: NetworkSymbol;
    isFiatVisible: boolean;
};

export const TransactionReviewCardContext = createContext<
    TransactionReviewCardContextValue | undefined
>(undefined);

export const useTransactionReviewCard = () => {
    const context = useContext(TransactionReviewCardContext);
    if (!context) {
        throw new Error('A review value must be rendered inside TransactionReviewCard');
    }

    return context;
};
