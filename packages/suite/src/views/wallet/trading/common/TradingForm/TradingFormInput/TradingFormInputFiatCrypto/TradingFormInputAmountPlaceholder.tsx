import { useFormContext } from 'react-hook-form';

import { selectLanguage } from '@suite/settings';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Spinner } from '@trezor/components';
import { NumberInputField } from '@trezor/product-components';

import { useSelector } from '#src/hooks/suite/useSelector';
import {
    type TradingAllFormProps,
    type TradingFormInputFiatCryptoProps,
} from '#src/types/trading/tradingForm';
import {
    TRADING_AMOUNT_PLACEHOLDER,
    getTradingAmountInputStyle,
} from '#src/views/wallet/trading/common/TradingForm/tradingFormInputsUtils';

type TradingFormInputAmountPlaceholderProps = {
    name: TradingFormInputFiatCryptoProps['cryptoInputName' | 'fiatInputName'];
};

export const TradingFormInputAmountPlaceholder = ({
    name,
}: TradingFormInputAmountPlaceholderProps) => {
    const locale = useSelector(selectLanguage);
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const { control } = useFormContext<TradingAllFormProps>();

    return (
        <NumberInputField
            isClean
            placeholderColor="contentSecondary"
            flex="1"
            name={name}
            placeholder={TRADING_AMOUNT_PLACEHOLDER}
            style={getTradingAmountInputStyle}
            locale={locale}
            control={control}
            rightContent={isDiscoveryRunning ? <Spinner size={20} /> : undefined}
        />
    );
};
