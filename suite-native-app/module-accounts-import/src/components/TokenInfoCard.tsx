import { useSelector } from 'react-redux';

import { useTokenMetadata } from '@suite-common/token';
import {
    type TokenDefinitionsRootState,
    selectIsSpecificCoinDefinitionKnown,
} from '@suite-common/token-definitions';
import { type TokenAddress } from '@suite-common/tokens';
import {
    ExactTokenAmountFormatter,
    TokenToFiatAmountFormatter,
    convertTokenValueToDecimal,
} from '@suite-native/formatters';
import { TokenIcon } from '@suite-native/tokens';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AccountImportOverviewCard } from './AccountImportOverviewCard';

type TokenInfoCardProps = {
    symbol: NetworkSymbol;
    balance?: string;
    contract: TokenAddress;
};

export const TokenInfoCard = ({ symbol, balance, contract }: TokenInfoCardProps) => {
    const token = useTokenMetadata(symbol, contract);
    const isSpecificCoinDefinitionKnown = useSelector((state: TokenDefinitionsRootState) =>
        selectIsSpecificCoinDefinitionKnown(state, symbol, contract),
    );

    if (!token?.symbol || !balance || !token.name || !isSpecificCoinDefinitionKnown) return null;

    const { name, decimals } = token;

    return (
        <AccountImportOverviewCard
            coinName={name}
            cryptoAmount={
                <ExactTokenAmountFormatter
                    value={convertTokenValueToDecimal(balance, decimals ?? 0)}
                    networkSymbol={symbol}
                    contractAddress={contract}
                    variant="body-xs"
                />
            }
            icon={<TokenIcon networkSymbol={symbol} contractAddress={contract} />}
        >
            <TokenToFiatAmountFormatter symbol={symbol} value={balance} contract={contract} />
        </AccountImportOverviewCard>
    );
};
