import { useSelector } from 'react-redux';

import { selectLanguage } from '@suite/settings';
import {
    type BuyFormSelectorState,
    selectBuyFormAmountError,
    selectBuyFormAmountInCrypto,
    selectBuyFormCryptoAmount,
    selectBuyFormFiatAmount,
    selectBuyFormIsAmountLoading,
} from '@suite-common/trading';

import { AmountInput } from '../../../components/AmountInput/AmountInput';
import { useBuyFormActions } from '../hooks/useBuyFormActions';

type BuyAmountFieldProps = {
    side: 'fiat' | 'crypto';
    'data-testid': string;
};

export const BuyAmountField = ({ side, 'data-testid': dataTestId }: BuyAmountFieldProps) => {
    const isCrypto = side === 'crypto';
    const locale = useSelector(selectLanguage);
    const value = useSelector(isCrypto ? selectBuyFormCryptoAmount : selectBuyFormFiatAmount);
    const amountInCrypto = useSelector(selectBuyFormAmountInCrypto);
    const amountError = useSelector(selectBuyFormAmountError);
    const isLoading = useSelector((state: BuyFormSelectorState) =>
        selectBuyFormIsAmountLoading(state, side),
    );
    const { changeAmount } = useBuyFormActions();

    const isActive = amountInCrypto === isCrypto;

    return (
        <AmountInput
            value={value}
            onChange={amount => changeAmount({ amount, amountInput: side })}
            locale={locale}
            hasError={isActive && !!amountError}
            isLoading={isLoading}
            data-testid={dataTestId}
        />
    );
};
