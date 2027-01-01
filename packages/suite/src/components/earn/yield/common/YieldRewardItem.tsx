import { HiddenPlaceholder, RedactNumericalValue } from '@suite/discreet-mode';
import { Row, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { TokenIcon } from '@trezor/product-components';

type YieldRewardItemProps = {
    formattedAmount: string;
    formattedFiatAmount: string | null;
    tokenSymbol: string;
    tokenAddress?: string | null;
    networkSymbol: NetworkSymbol;
};

export const YieldRewardItem = ({
    formattedAmount,
    formattedFiatAmount,
    tokenSymbol,
    tokenAddress,
    networkSymbol,
}: YieldRewardItemProps) => (
    <Row
        justifyContent="space-between"
        alignItems="center"
        gap={16}
        data-testid={`@yield/rewards/item/${tokenSymbol.toLowerCase()}`}
    >
        <Row gap={12} alignItems="center" flex="1" overflow="hidden">
            <TokenIcon
                networkSymbol={networkSymbol}
                contractAddress={tokenAddress}
                placeholder={tokenSymbol}
                size={24}
                isBordered={false}
            />
            <HiddenPlaceholder>
                <Text
                    typographyStyle="body-md-strong"
                    data-testid="@yield/rewards/reward-amount-with-symbol"
                >
                    <RedactNumericalValue wholeValue value={formattedAmount} /> {tokenSymbol}
                </Text>
            </HiddenPlaceholder>
        </Row>

        <HiddenPlaceholder>
            <Text
                typographyStyle="body-md"
                intent="neutral"
                priority="secondary"
                data-testid="@yield/rewards/reward-fiat-amount"
            >
                {formattedFiatAmount ? (
                    <>
                        ≈ <RedactNumericalValue value={formattedFiatAmount} />
                    </>
                ) : (
                    '—'
                )}
            </Text>
        </HiddenPlaceholder>
    </Row>
);
