import { type DeviceKey } from '@suite-common/suite-types';
import { toTokenSymbol } from '@suite-common/tokens';
import { TokenIcon } from '@trezor/product-components';

import { YieldVaultDetailBalanceCardActions } from './YieldVaultDetailBalanceCardActions';
import { YieldVaultDetailBalanceCardPromo } from './YieldVaultDetailBalanceCardPromo';
import { useYieldVaultDetail } from './useYieldVaultDetail';
import { EarnPositionBalanceCard } from '../../common/position/EarnPositionBalanceCard';

type YieldVaultDetailBalanceCardProps = {
    deviceKey: DeviceKey | undefined;
};

export const YieldVaultDetailBalanceCard = ({ deviceKey }: YieldVaultDetailBalanceCardProps) => {
    const { account, vault, receiptToken, fiatAmount, hasDepositableBalance } =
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

    const actions = <YieldVaultDetailBalanceCardActions deviceKey={deviceKey} />;

    const bottomContent =
        hasDepositableBalance && vault.status.enter ? (
            <YieldVaultDetailBalanceCardPromo />
        ) : undefined;

    return (
        <EarnPositionBalanceCard
            translationId="TR_EARN_YIELD_VAULT_DETAIL_TOKEN_BALANCE"
            fiatAmount={fiatAmount}
            cryptoAmount={receiptToken.balance}
            symbol={toTokenSymbol(receiptToken.symbol)}
            tokenDecimals={receiptToken.decimals}
            icon={icon}
            actions={actions}
            bottomContent={bottomContent}
        />
    );
};
