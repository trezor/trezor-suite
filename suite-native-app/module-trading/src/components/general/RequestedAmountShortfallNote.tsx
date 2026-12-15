import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { useFormatters } from '@suite-common/formatters';
import { type RequestedAmountShortfall, useFormatCryptoValue } from '@suite-common/trading';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Text } from '@suite-native/atoms';
import { Translation, selectLocale } from '@suite-native/intl';
import { BigNumber } from '@trezor/utils';

export type RequestedAmountShortfallNoteProps = {
    shortfall: RequestedAmountShortfall;
};

export const RequestedAmountShortfallNote = ({ shortfall }: RequestedAmountShortfallNoteProps) => {
    const locale = useSelector(selectLocale);
    const { BaseCurrencyAmountFormatter } = useFormatters();
    const formatCryptoValue = useFormatCryptoValue();

    const percentFormatter = useMemo(
        () =>
            new Intl.NumberFormat(locale, {
                style: 'percent',
                maximumFractionDigits: 1,
            }),
        [locale],
    );

    const { cryptoShortfall, fiatShortfall } = shortfall;
    const formattedShortfall = cryptoShortfall
        ? formatCryptoValue(cryptoShortfall.amount, cryptoShortfall.cryptoId)
        : fiatShortfall &&
          BaseCurrencyAmountFormatter.format(
              asBaseCurrencyAmount(new BigNumber(fiatShortfall.amount)),
              { currency: fiatShortfall.currency },
          );

    if (!formattedShortfall) {
        return null;
    }

    const formattedShortfallRatio = percentFormatter.format(shortfall.shortfallRatio);

    return (
        <Text variant="body-sm" color="contentSecondary">
            <Translation
                id="moduleTrading.providerListItem.lessToReceiveThanRequested"
                values={{ percent: formattedShortfallRatio, amount: formattedShortfall }}
            />
        </Text>
    );
};
