import { useIntl } from 'react-intl';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { useCurrencyAmountParts } from '@suite-common/formatters';
import type { TokenAddress } from '@suite-common/tokens';
import { Text, Tooltip } from '@trezor/components';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { RelativeTime } from '@trezor/product-components';

import { BaseCurrencyValue } from '#src/components/suite/BaseCurrencyValue';

interface PriceTickerProps {
    symbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    showLoadingSkeleton?: boolean;
}

export const PriceTicker = ({
    symbol,
    contractAddress,
    showLoadingSkeleton = true,
}: PriceTickerProps) => {
    const { locale } = useIntl();
    const { currencySymbol, currencySymbolSeparator, isCurrencySymbolFirst } =
        useCurrencyAmountParts({ locale });
    const pricePlaceholder = isCurrencySymbolFirst
        ? `${currencySymbol}${currencySymbolSeparator}-`
        : `-${currencySymbolSeparator}${currencySymbol}`;

    return (
        <HiddenPlaceholder>
            <BaseCurrencyValue
                amount="1"
                symbol={symbol}
                tokenAddress={contractAddress}
                showLoadingSkeleton={showLoadingSkeleton}
                fiatRateFormatterOptions={{
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 4,
                }}
            >
                {({ rate, timestamp }) =>
                    rate && timestamp ? (
                        <Tooltip
                            maxWidth={285}
                            placement="top"
                            content={
                                <Translation
                                    id="TR_LAST_UPDATE"
                                    values={{ value: <RelativeTime timestamp={timestamp} /> }}
                                />
                            }
                        >
                            <Text typographyStyle="body-md" intent="neutral">
                                {rate}
                            </Text>
                        </Tooltip>
                    ) : (
                        <Text typographyStyle="body-md" intent="neutral">
                            {pricePlaceholder}
                        </Text>
                    )
                }
            </BaseCurrencyValue>
        </HiddenPlaceholder>
    );
};
