import { AssetFiatValue } from '@suite/assets';
import { selectRouteName } from '@suite/router';
import { selectEvmAccountFiatBalance } from '@suite-common/assets';
import { useFormatters } from '@suite-common/formatters';
import { type Account } from '@suite-common/wallet-types';
import { Row, Text } from '@trezor/components';
import { NetworkIcon } from '@trezor/product-components';

import { useSelector } from '#src/hooks/suite/useSelector';

type EvmAccountBalanceProps = {
    account: Account;
};

export const EvmAccountBalance = ({ account }: EvmAccountBalanceProps) => {
    const { NetworkNameFormatter } = useFormatters();
    const route = useSelector(selectRouteName);
    const balance = useSelector(state => selectEvmAccountFiatBalance(state, account.key));

    if (route !== 'wallet-index' && route !== 'wallet-details' && route !== 'wallet-receive') {
        return (
            <Row gap={4} data-testid="@wallet/evm-operation-network">
                <NetworkIcon networkSymbol={account.symbol} size={16} />
                <Text typographyStyle="body-xs">
                    <NetworkNameFormatter value={account.symbol} />
                </Text>
            </Row>
        );
    }

    return (
        <Text
            intent="neutral"
            priority="secondary"
            typographyStyle="body-xs"
            data-testid="@wallet/account/fiat-amount"
        >
            {balance.isApproximate && '≈ '}
            <AssetFiatValue amount={balance.fiatValue} />
        </Text>
    );
};
