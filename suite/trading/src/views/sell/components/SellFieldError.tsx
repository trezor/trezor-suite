import { useSelector } from 'react-redux';

import { type CryptoId } from 'invity-api';

import {
    type TradingAmountType,
    selectSellFormFiatCurrency,
    selectSellFormIsAmountInSats,
    selectSellFormNetworkSymbol,
    useSellFormAmountError,
} from '@suite-common/trading';

import { FieldErrorBadge } from '../../../components/FieldErrorBadge/FieldErrorBadge';
import { useAmountErrorMessage } from '../../../hooks/useAmountErrorMessage';

type SellFieldErrorProps = {
    cryptoId: CryptoId;
    side: TradingAmountType;
};

export const SellFieldError = ({ cryptoId, side }: SellFieldErrorProps) => {
    const fiatCurrency = useSelector(selectSellFormFiatCurrency);
    const networkSymbol = useSelector(selectSellFormNetworkSymbol);
    const isAmountInSats = useSelector(selectSellFormIsAmountInSats);
    const { amountError, isQuoteLoading } = useSellFormAmountError(side);
    const errorMessage = useAmountErrorMessage({
        amountError,
        fiatCurrency,
        cryptoId,
        networkSymbol,
        isAmountInSats,
    });

    return (
        <FieldErrorBadge
            errorMessage={isQuoteLoading ? undefined : errorMessage}
            data-testid={`@trading/form/${side === 'crypto' ? 'you-pay' : 'you-get'}/error`}
        />
    );
};
