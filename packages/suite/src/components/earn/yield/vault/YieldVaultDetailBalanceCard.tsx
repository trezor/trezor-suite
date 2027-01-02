import { Translation } from '@suite/intl';
import { toTokenSymbol } from '@suite-common/tokens';
import { isYieldDepositAvailable } from '@suite-common/wallet-core';
import { Column, Text } from '@trezor/components';
import { TokenIcon } from '@trezor/product-components';

import { YieldVaultDetailBalanceCardActions } from './YieldVaultDetailBalanceCardActions';
import { YieldVaultDetailBalanceCardPromo } from './YieldVaultDetailBalanceCardPromo';
import { useYieldVaultDetail } from './useYieldVaultDetail';
import { EarnPositionBalanceCard } from '../../common/position/EarnPositionBalanceCard';

export const YieldVaultDetailBalanceCard = () => {
    const { account, vault, receiptToken, fiatAmount, hasDepositableBalance, messageSystem } =
        useYieldVaultDetail();

    const icon = (
        <TokenIcon
            networkSymbol={account.symbol}
            contractAddress={receiptToken.vaultToken?.address}
            size={20}
            isBordered={false}
            isTransparent={true}
            wrappedTokenIcon="network"
        />
    );

    const actions = <YieldVaultDetailBalanceCardActions />;

    const getBottomContent = () => {
        if (messageSystem.deposit.isDisabled) return null;

        if (!isYieldDepositAvailable(vault)) {
            return (
                <Column padding={20}>
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation id="TR_EARN_YIELD_DEPOSITS_PAUSED" />
                    </Text>
                </Column>
            );
        }

        return hasDepositableBalance ? <YieldVaultDetailBalanceCardPromo /> : null;
    };

    return (
        <EarnPositionBalanceCard
            translationId="TR_EARN_YIELD_VAULT_DETAIL_TOKEN_BALANCE"
            fiatAmount={fiatAmount}
            cryptoAmount={receiptToken.balance}
            symbol={toTokenSymbol(receiptToken.symbol)}
            tokenDecimals={receiptToken.decimals}
            icon={icon}
            actions={actions}
            bottomContent={getBottomContent()}
        />
    );
};
