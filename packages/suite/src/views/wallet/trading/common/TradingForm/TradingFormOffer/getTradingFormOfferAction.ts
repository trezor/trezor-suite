export type TradingFormOfferAction = 'confirm' | 'fee-estimate-error' | 'none';

type GetTradingFormOfferActionParams = {
    isReadyExceptNetworkFee: boolean;
    isNetworkFeeMissing: boolean;
    hasComposeFailed: boolean;
};

export const getTradingFormOfferAction = ({
    isReadyExceptNetworkFee,
    isNetworkFeeMissing,
    hasComposeFailed,
}: GetTradingFormOfferActionParams): TradingFormOfferAction => {
    if (!isReadyExceptNetworkFee) {
        return 'none';
    }

    if (!isNetworkFeeMissing) {
        return 'confirm';
    }

    return hasComposeFailed ? 'fee-estimate-error' : 'none';
};
