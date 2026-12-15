import { BaseCurrencyValue } from '@suite/amount';
import { UNAVAILABLE_ASSET_VALUE } from '@suite/assets';
import { Translation } from '@suite/intl';
import type { TokenAddress } from '@suite-common/tokens';
import { Text, Tooltip } from '@trezor/components';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { RelativeTime } from '@trezor/product-components';

interface PriceTickerProps {
    symbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    showLoadingSkeleton?: boolean;
}

export const PriceTicker = ({
    symbol,
    contractAddress,
    showLoadingSkeleton = true,
}: PriceTickerProps) => (
    // A market price is public, so discreet mode does not hide it.
    <BaseCurrencyValue
        amount="1"
        symbol={symbol}
        tokenAddress={contractAddress}
        showLoadingSkeleton={showLoadingSkeleton}
        disableHiddenPlaceholder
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
                    {UNAVAILABLE_ASSET_VALUE}
                </Text>
            )
        }
    </BaseCurrencyValue>
);
