import { useSelector } from 'react-redux';

import { selectLanguage } from '@suite/settings';
import {
    type TradingAmountType,
    useSellFormAmount,
    useSellFormAmountError,
} from '@suite-common/trading';

import { AmountInput } from '../../../components/AmountInput/AmountInput';
import { useSellFormActions } from '../hooks/useSellFormActions';

type SellAmountFieldProps = {
    side: TradingAmountType;
};

export const SellAmountField = ({ side }: SellAmountFieldProps) => {
    const locale = useSelector(selectLanguage);
    const { value, isLoading } = useSellFormAmount(side);
    const { amountError } = useSellFormAmountError(side);
    const { changeAmount } = useSellFormActions();

    return (
        <AmountInput
            value={value}
            onChange={amount => changeAmount({ amount, amountInput: side })}
            locale={locale}
            hasError={!!amountError}
            isLoading={isLoading}
            data-testid={`@trading/form/${side}-input`}
        />
    );
};
