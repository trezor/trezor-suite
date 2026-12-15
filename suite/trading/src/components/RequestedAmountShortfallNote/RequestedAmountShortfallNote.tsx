import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectLanguage } from '@suite/settings';
import { useFormatters } from '@suite-common/formatters';
import { type RequestedAmountShortfall, useFormatCryptoValue } from '@suite-common/trading';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { localizePercentage } from '@suite-common/wallet-utils';
import { Text } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

type RequestedAmountShortfallNoteProps = {
    shortfall: RequestedAmountShortfall;
};

export const RequestedAmountShortfallNote = ({ shortfall }: RequestedAmountShortfallNoteProps) => {
    const language = useSelector(selectLanguage);
    const { BaseCurrencyAmountFormatter } = useFormatters();
    const formatCryptoValue = useFormatCryptoValue();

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

    const formattedShortfallRatio = localizePercentage({
        valueInFraction: shortfall.shortfallRatio,
        locale: language,
    });

    return (
        <Text
            typographyStyle="body-sm"
            intent="neutral"
            priority="secondary"
            data-testid="@trading/quote/shortfall-note"
        >
            <Translation
                id="TR_TRADING_LESS_TO_RECEIVE_THAN_REQUESTED"
                values={{ percent: formattedShortfallRatio, amount: formattedShortfall }}
            />
        </Text>
    );
};
