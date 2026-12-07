import { useIntl } from 'react-intl';
import { useSelector } from 'react-redux';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { selectIsDiscreteModeActive } from '@suite-common/discreet-mode';
import { useCurrencyAmountParts, useFormatters } from '@suite-common/formatters';
import { type TokenAddress } from '@suite-common/tokens';
import { type AssetBalance } from '@suite-common/wallet-types';
import { asAmountUnit } from '@suite-common/wallet-utils';
import {
    Column,
    type FrameProps,
    TOOLTIP_DELAY_LONG,
    Text,
    TruncateWithTooltip,
} from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { AssetValue } from '../AssetValue';

export type AssetItemBalanceProps = Pick<FrameProps, 'width' | 'maxWidth'> & {
    networkSymbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    balance: AssetBalance;
    isDisabled?: boolean;
    fiatAmountTestId?: string;
    cryptoAmountTestId?: string;
};

export const AssetItemBalance = ({
    networkSymbol,
    contractAddress,
    balance: { cryptoAmount, fiatAmount },
    isDisabled,
    fiatAmountTestId,
    cryptoAmountTestId,
    width,
    maxWidth,
}: AssetItemBalanceProps) => {
    const { BaseCurrencyAmountFormatter } = useFormatters();
    const { locale } = useIntl();
    const { currencySymbol, currencySymbolSeparator, isCurrencySymbolFirst } =
        useCurrencyAmountParts({ locale });
    const fiatPlaceholder = isCurrencySymbolFirst
        ? `${currencySymbol}${currencySymbolSeparator}-`
        : `-${currencySymbolSeparator}${currencySymbol}`;
    const isDiscreetMode = useSelector(selectIsDiscreteModeActive);
    const fiatValue =
        fiatAmount === null ? (
            fiatPlaceholder
        ) : (
            <HiddenPlaceholder>
                <BaseCurrencyAmountFormatter value={fiatAmount} />
            </HiddenPlaceholder>
        );
    const cryptoValue = (
        <AssetValue
            amount={asAmountUnit(new BigNumber(cryptoAmount))}
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            isCompact
        />
    );

    return (
        <Column
            alignItems="flex-end"
            minWidth={0}
            overflow="hidden"
            width={width}
            maxWidth={maxWidth}
        >
            <Text
                data-testid={fiatAmountTestId}
                typographyStyle="body-md"
                intent="neutral"
                isDisabled={isDisabled}
                ellipsisLineCount={1}
                maxWidth="100%"
            >
                {isDiscreetMode || fiatAmount === null ? (
                    fiatValue
                ) : (
                    <TruncateWithTooltip delayShow={TOOLTIP_DELAY_LONG}>
                        {fiatValue}
                    </TruncateWithTooltip>
                )}
            </Text>
            <Text
                data-testid={cryptoAmountTestId}
                typographyStyle="body-sm"
                intent="neutral"
                priority="secondary"
                isDisabled={isDisabled}
                ellipsisLineCount={1}
                maxWidth="100%"
            >
                {isDiscreetMode ? (
                    cryptoValue
                ) : (
                    <TruncateWithTooltip delayShow={TOOLTIP_DELAY_LONG}>
                        {cryptoValue}
                    </TruncateWithTooltip>
                )}
            </Text>
        </Column>
    );
};
