import { useSelector } from 'react-redux';

import {
    type SellFormSelectorState,
    selectSellFormIsSubdivisionMissing,
    useSellFormQuote,
    useTradingSellCatalogQuery,
} from '@suite-common/trading';

import { OfferMessageCard } from '../../../components/OfferMessageCard/OfferMessageCard';

export const SellOfferMessage = () => {
    const { data: sellCatalog } = useTradingSellCatalogQuery();
    const isSubdivisionMissing = useSelector((state: SellFormSelectorState) =>
        selectSellFormIsSubdivisionMissing(state, sellCatalog),
    );
    const { hasNoOffer } = useSellFormQuote();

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
