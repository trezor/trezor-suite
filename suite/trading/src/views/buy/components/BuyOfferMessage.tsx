import { useSelector } from 'react-redux';

import {
    type BuyFormSelectorState,
    selectBuyFormHasNoOffer,
    selectBuyFormIsSubdivisionMissing,
    useBuyCatalogQuery,
} from '@suite-common/trading';

import { OfferMessageCard } from '../../../components/OfferMessageCard/OfferMessageCard';
import { useBuyQuotes } from '../hooks/useBuyQuotes';

export const BuyOfferMessage = () => {
    const { data: buyCatalog } = useBuyCatalogQuery();
    const isSubdivisionMissing = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormIsSubdivisionMissing(state, buyCatalog?.buyInfo),
    );
    const { isLoading, isError } = useBuyQuotes();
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

    // TODO: Agree on an inline error and retry action with design. For now the form shows a toast.
    if (hasNoOffer && !isLoading && !isError) {
        return (
            <OfferMessageCard
                message="TR_TRADING_NO_OFFER_BUY_OR_SELL"
                dataTestId="trading-offer-found-none"
            />
        );
    }

    return null;
};
