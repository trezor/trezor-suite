import { FormattedCryptoAmount } from '@suite/amount';
import { Row, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { TokenIcon } from '@trezor/product-components';

type YieldTokenValueToken = {
    symbol: string;
    networkSymbol: NetworkSymbol;
    contractAddress: string | null;
    decimals: number;
};

type YieldTokenValueProps = {
    token: YieldTokenValueToken;
    amount: string;
    isCompact: boolean;
    'data-testid'?: string;
};

export const YieldTokenValue = ({
    token,
    amount,
    isCompact,
    'data-testid': dataTestId,
}: YieldTokenValueProps) => (
    <Row alignItems="center" gap={8}>
        <TokenIcon
            size={24}
            networkSymbol={token.networkSymbol}
            contractAddress={token.contractAddress}
            placeholder={token.symbol}
            showNetworkIcon
            isBordered={false}
        />
        <Text typographyStyle="body-md-strong">
            {amount ? (
                <FormattedCryptoAmount
                    value={amount}
                    networkSymbol={token.symbol}
                    tokenDecimals={token.decimals}
                    isCompact={isCompact}
                    data-testid={dataTestId}
                />
            ) : (
                '—'
            )}
        </Text>
    </Row>
);
