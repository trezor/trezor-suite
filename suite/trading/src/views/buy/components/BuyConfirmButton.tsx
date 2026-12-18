import { Translation } from '@suite/intl';
import { ArrowSquareOutIcon } from '@trezor/icons';

import { OfferConfirmButton } from '../../../components/OfferConfirmButton/OfferConfirmButton';
import { useSelectedBuyProvider } from '../hooks/useSelectedBuyProvider';

type BuyConfirmButtonProps = {
    onConfirm: () => Promise<unknown>;
    isDisabled: boolean;
};

export const BuyConfirmButton = ({ onConfirm, isDisabled }: BuyConfirmButtonProps) => {
    const { name: providerName } = useSelectedBuyProvider();

    return (
        <OfferConfirmButton
            iconRight={ArrowSquareOutIcon}
            data-testid="@trading/offer/buy-button"
            isDisabled={isDisabled}
            onConfirm={onConfirm}
        >
            <Translation id="TR_TRADING_BUY_VIA" values={{ providerName }} />
        </OfferConfirmButton>
    );
};
