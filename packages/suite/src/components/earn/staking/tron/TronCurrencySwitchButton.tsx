import { AssetSymbol } from '@suite/assets';
import { type Rate } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { EarnAmountCurrencySwitch } from '#src/components/earn/common/EarnAmountCurrencySwitch';

interface TronCurrencySwitchButtonProps {
    rate?: Rate;
    currency: 'crypto' | 'fiat';
    setCurrency: (currency: 'crypto' | 'fiat') => void;
    fiatCurrencySymbol: string;
    networkSymbol: NetworkSymbol;
}

export const TronCurrencySwitchButton = ({
    rate,
    currency,
    setCurrency,
    fiatCurrencySymbol,
    networkSymbol,
}: TronCurrencySwitchButtonProps) => {
    if (!rate?.rate) return null;

    const currencySymbol =
        currency === 'crypto' ? fiatCurrencySymbol : <AssetSymbol networkSymbol={networkSymbol} />;

    const onToggle = () => {
        const newCurrency = currency === 'crypto' ? 'fiat' : 'crypto';
        setCurrency(newCurrency);
    };

    return (
        <EarnAmountCurrencySwitch
            currency={currencySymbol}
            onClick={onToggle}
            data-testid="@staking/tron-form/currency-switch-button"
        />
    );
};
