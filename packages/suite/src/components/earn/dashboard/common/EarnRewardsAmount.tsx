import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { useFormatters } from '@suite-common/formatters';
import { type TokenSymbol } from '@suite-common/tokens';
import { Text, type TextProps } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

type EarnRewardsAmountProps = {
    symbol: NetworkSymbol | TokenSymbol;
    rewards: string;
    apy: number | null;
    /** Decimals of the token the reward is denominated in; a stablecoin reads money-like. */
    tokenDecimals?: number;
    intent?: TextProps['intent'];
    priority?: TextProps['priority'];
    isDisabled?: TextProps['isDisabled'];
    'data-testid'?: string;
};

export const EarnRewardsAmount = ({
    symbol,
    rewards,
    apy,
    tokenDecimals,
    intent,
    priority,
    isDisabled,
    'data-testid': dataTestId,
}: EarnRewardsAmountProps) => {
    const { CryptoAmountFormatter } = useFormatters();

    if (!apy)
        return (
            <Text
                typographyStyle="body-sm"
                intent={intent}
                priority={priority}
                isDisabled={isDisabled}
            >
                <Translation id="TR_EARN_RATE_REQUIRED" />
            </Text>
        );

    return (
        <Text
            typographyStyle="body-sm-strong"
            data-testid={dataTestId}
            intent={intent}
            priority={priority}
            isDisabled={isDisabled}
        >
            <HiddenPlaceholder>
                <CryptoAmountFormatter
                    value={rewards}
                    symbol={symbol}
                    isBalance
                    withSymbol
                    formatStyle="compact-balance"
                    tokenDecimals={tokenDecimals}
                />
            </HiddenPlaceholder>
        </Text>
    );
};
