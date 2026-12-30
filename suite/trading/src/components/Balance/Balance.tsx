import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { useFormatters } from '@suite-common/formatters';
import { Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

type BalanceProps = {
    balance: string;
    networkSymbol: NetworkSymbol;
    tokenDecimals: number | undefined;
};

export const Balance = ({ balance, networkSymbol, tokenDecimals }: BalanceProps) => {
    const { CryptoAmountFormatter } = useFormatters();

    return (
        <Text intent="neutral" priority="secondary" typographyStyle="body-sm">
            <Translation id="TR_BALANCE" />
            {': '}
            <HiddenPlaceholder>
                <CryptoAmountFormatter
                    value={isNaN(Number(balance)) ? '0' : balance}
                    symbol={networkSymbol}
                    tokenDecimals={tokenDecimals}
                    withSymbol={false}
                    formatStyle="compact-balance"
                    isBalance
                />
            </HiddenPlaceholder>
        </Text>
    );
};
