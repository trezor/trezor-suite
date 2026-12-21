import { useSelector } from 'react-redux';

import {
    type BuyFormSelectorState,
    selectBuyFormIsSubdivisionMissing,
    useBuyCatalogQuery,
} from '@suite-common/trading';

import { OfferMessageCard } from '../../../components/OfferMessageCard/OfferMessageCard';
import { useBuyFormQuoteState } from '../hooks/useBuyFormQuoteState';

export const BuyOfferMessage = () => {
    const { data: buyCatalog } = useBuyCatalogQuery();
    const isSubdivisionMissing = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormIsSubdivisionMissing(state, buyCatalog?.buyInfo),
    );
    const { hasNoOffer } = useBuyFormQuoteState();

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
