import { useSelector } from 'react-redux';

import {
    type BuyFormSelectorState,
    selectBuyFormHasNoOffer,
    selectBuyFormIsSubdivisionMissing,
    useTradingBuyCatalogQuery,
} from '@suite-common/trading';

import { OfferMessageCard } from '../../../components/OfferMessageCard/OfferMessageCard';

export const BuyOfferMessage = () => {
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const isSubdivisionMissing = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormIsSubdivisionMissing(state, buyCatalog?.buyInfo),
    );
    const hasNoOffer = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormHasNoOffer(state, buyCatalog?.buyInfo),
    );

    if (isSubdivisionMissing) {
        return (
            <OfferMessageCard
                message="TR_TRADING_SUBDIVISION_REQUIRED_FOR_OFFERS"
                dataTestId="trading-offer-subdivision-required"
            />
        );
    }

    if (hasNoOffer) {
        return (
            <OfferMessageCard
                message="TR_TRADING_NO_OFFER_BUY_OR_SELL"
                dataTestId="trading-offer-found-none"
            />
        );
    }

    return null;
};
