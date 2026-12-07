import { useIntl } from 'react-intl';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { useCurrencyAmountParts, useFormatters } from '@suite-common/formatters';
import { type BaseCurrencyAmount } from '@suite-common/wallet-types';

type AssetFiatValueProps = {
    amount: BaseCurrencyAmount | null;
};

export const AssetFiatValue = ({ amount }: AssetFiatValueProps) => {
    const { BaseCurrencyAmountFormatter } = useFormatters();
    const { locale } = useIntl();
    const { currencySymbol, currencySymbolSeparator, isCurrencySymbolFirst } =
        useCurrencyAmountParts({ locale });

    if (amount === null) {
        return isCurrencySymbolFirst
            ? `${currencySymbol}${currencySymbolSeparator}-`
            : `-${currencySymbolSeparator}${currencySymbol}`;
    }

    return (
        <HiddenPlaceholder>
            <BaseCurrencyAmountFormatter value={amount} />
        </HiddenPlaceholder>
    );
};
