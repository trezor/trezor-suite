import { createIntl } from 'react-intl';

import { getFormatters, joinAmountWithSymbol } from '@suite-common/formatters';
import { PROTO } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { formatTradingCryptoLimit, formatTradingFiatLimit } from './formatTradingLimitAmount';

const createFormatters = (bitcoinAmountUnit: PROTO.AmountUnit) =>
    getFormatters({
        locale: 'en',
        baseCurrency: 'usd',
        bitcoinAmountUnit,
        intl: createIntl({ locale: 'en' }),
        is24HourFormat: true,
    });

describe(formatTradingFiatLimit.name, () => {
    it('formats the limit as an amount of the fiat currency', () => {
        const { BaseCurrencyAmountFormatter } = createFormatters(PROTO.AmountUnit.BITCOIN);

        expect(
            formatTradingFiatLimit({
                amount: '5000.99',
                fiatCurrency: 'eur',
                BaseCurrencyAmountFormatter,
            }),
        ).toBe('€5,000.99');
    });
});

describe(formatTradingCryptoLimit.name, () => {
    const btc = asNetworkSymbol('btc');

    it('shows the limit in sats when the amount is typed in sats', () => {
        const { CryptoAmountFormatter } = createFormatters(PROTO.AmountUnit.SATOSHI);

        expect(
            formatTradingCryptoLimit({
                amount: '0.0001622',
                networkSymbol: btc,
                isAmountInSats: true,
                CryptoAmountFormatter,
                formatUnits: () => 'units',
            }),
        ).toBe(joinAmountWithSymbol('16,220', 'sat'));
    });

    it('formats the limit in main units when the amount is not in sats', () => {
        const { CryptoAmountFormatter } = createFormatters(PROTO.AmountUnit.BITCOIN);

        expect(
            formatTradingCryptoLimit({
                amount: '0.0001622',
                networkSymbol: btc,
                isAmountInSats: false,
                CryptoAmountFormatter,
                formatUnits: amount => `${amount} units`,
            }),
        ).toBe('0.0001622 units');
    });
});
