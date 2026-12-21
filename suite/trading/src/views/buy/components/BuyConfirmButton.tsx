import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectSelectedBuyProvider } from '@suite-common/trading';
import { ArrowSquareOutIcon } from '@trezor/icons';

import { OfferConfirmButton } from '../../../components/OfferConfirmButton/OfferConfirmButton';

type BuyConfirmButtonProps = {
    onConfirm: () => Promise<unknown>;
    isDisabled: boolean;
};

export const BuyConfirmButton = ({ onConfirm, isDisabled }: BuyConfirmButtonProps) => {
    const provider = useSelector(selectSelectedBuyProvider);

    if (!provider) {
        return null;
    }

    return (
        <OfferConfirmButton
            iconRight={ArrowSquareOutIcon}
            data-testid="@trading/offer/buy-button"
            isDisabled={isDisabled}
            onConfirm={onConfirm}
        >
            <Translation id="TR_TRADING_BUY_VIA" values={{ providerName: provider.companyName }} />
        </OfferConfirmButton>
    );
};
