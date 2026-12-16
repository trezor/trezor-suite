import { FormattedCryptoAmount } from '@suite/amount';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { getFiatCurrencyFlag } from '@suite-common/flags';
import { cryptoIdToNetworkSymbolAndContractAddress } from '@suite-common/trading';
import { Flag, Row } from '@trezor/components';
import { selectShouldShowNetworkIcon } from '@trezor/product-components';
import { exhaustive } from '@trezor/type-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { TradingCoinLogo } from '#src/views/wallet/trading/common/TradingCoinLogo';

import { type TradingTransactionSide } from './tradingTransactionItemUtils';

type TradingTransactionSideAmountProps = {
    side: TradingTransactionSide;
    'data-testid'?: string;
};

export const TradingTransactionSideAmount = ({
    side,
    'data-testid': dataTestId,
}: TradingTransactionSideAmountProps) => {
    const cryptoId = side.type === 'crypto' ? side.cryptoId : undefined;
    const { networkSymbol, contractAddress } = cryptoIdToNetworkSymbolAndContractAddress(cryptoId);
    const showNetworkIcon = useSelector(state =>
        selectShouldShowNetworkIcon(state, networkSymbol, contractAddress),
    );

    switch (side.type) {
        case 'crypto': {
            return (
                <Row gap={8}>
                    <TradingCoinLogo
                        cryptoId={side.cryptoId}
                        size={32}
                        showNetworkIcon={showNetworkIcon}
                    />
                    <FormattedCryptoAmount
                        value={side.amount}
                        networkSymbol={networkSymbol}
                        contractAddress={contractAddress}
                        data-testid={dataTestId}
                        isCompact
                    />
                </Row>
            );
        }
        case 'fiat': {
            const flag = getFiatCurrencyFlag(side.fiatCurrency);

            return (
                <Row gap={8}>
                    {flag && <Flag country={flag} size={32} />}
                    <HiddenPlaceholder
                        data-testid={dataTestId}
                        value={`${side.amount} ${side.fiatCurrency}`}
                    />
                </Row>
            );
        }
        default:
            return exhaustive(side);
    }
};
