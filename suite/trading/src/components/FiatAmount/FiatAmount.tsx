import { HiddenPlaceholder } from '@suite/discreet-mode';
import { useFormatters } from '@suite-common/formatters';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { getDecimalsForBaseCurrency } from '@suite-common/wallet-utils';
import { isFiatBaseCurrencyCode } from '@trezor/blockchain-link-types';
import { BigNumber } from '@trezor/utils';

type FiatAmountProps = {
    amount?: string;
    fiatCurrency?: string;
};

export const FiatAmount = ({ amount, fiatCurrency }: FiatAmountProps) => {
    const { BaseCurrencyAmountFormatter } = useFormatters();
    const formatterOptions =
        fiatCurrency && isFiatBaseCurrencyCode(fiatCurrency)
            ? {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: getDecimalsForBaseCurrency({
                      code: fiatCurrency,
                      isInSats: false,
                  }),
              }
            : undefined;

    return (
        <HiddenPlaceholder>
            {amount?.trim() ? (
                <BaseCurrencyAmountFormatter
                    value={asBaseCurrencyAmount(new BigNumber(amount))}
                    currency={fiatCurrency}
                    {...formatterOptions}
                />
            ) : (
                <>{fiatCurrency?.toUpperCase()}</>
            )}
        </HiddenPlaceholder>
    );
};
