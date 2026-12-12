import { selectBuyFormHasNoOffer, selectBuyFormIsSubdivisionMissing } from '@suite-common/trading';

import { OfferMessageCard } from '../../../components/OfferMessageCard/OfferMessageCard';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';

export const BuyOfferMessage = () => {
    const isSubdivisionMissing = useBuyFormSelector(selectBuyFormIsSubdivisionMissing);
    const hasNoOffer = useBuyFormSelector(selectBuyFormHasNoOffer);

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
