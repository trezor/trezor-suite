import { useSelector } from 'react-redux';

import { BaseCurrencyValue } from '@suite/amount';
import { Translation } from '@suite/intl';
import { useFormatters } from '@suite-common/formatters';
import { toTokenSymbol } from '@suite-common/tokens';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import {
    type AccountsRootState,
    type EarnListRootState,
    type YieldListItem,
    selectAccountByKey,
    selectYieldListItemFiatAmount,
} from '@suite-common/wallet-core';
import { isWrappedNativeToken } from '@trezor/network-ethereum-suite-common';
import { TokenIcon } from '@trezor/product-components';

import { useOpenYieldVault } from '../../yield/hooks/useOpenYieldVault';
import { EarnPositionCard } from '../EarnPositionCard';
import { EarnRateBadge } from '../EarnRateBadge';

type YieldPositionCardProps = {
    position: YieldListItem;
};

export const YieldPositionCard = ({ position }: YieldPositionCardProps) => {
    const { CryptoAmountFormatter } = useFormatters();

    const {
        accountKey,
        networkSymbol,
        vaultName,
        apy,
        token,
        tokenSymbol,
        tokenBalance,
        tokenContractAddress,
        receiptTokenContract,
    } = position;

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    const fiatValue = useSelector((state: EarnListRootState) =>
        selectYieldListItemFiatAmount(state, position),
    );

    const onPositionCardClick = useOpenYieldVault({
        from: 'earn-positions',
        account,
        vaultId: position.yieldId,
        vaultAddress: receiptTokenContract,
    });

    if (!account) return null;

    const displaySymbol = isWrappedNativeToken(networkSymbol, tokenContractAddress)
        ? toTokenSymbol(getNetworkDisplaySymbol(networkSymbol))
        : tokenSymbol;

    const icon = (
        <TokenIcon
            networkSymbol={networkSymbol}
            contractAddress={tokenContractAddress}
            showNetworkIcon
            wrappedTokenIcon="network"
            isBordered={false}
            isTransparent={true}
            size={40}
        />
    );

    const fiatAmount = fiatValue && (
        <BaseCurrencyValue
            amount={fiatValue.toFixed()}
            symbol={networkSymbol}
            shouldConvert={false}
        />
    );

    const cryptoAmount =
        tokenBalance === null ? (
            <Translation id="TR_EARN_N_A" />
        ) : (
            <CryptoAmountFormatter
                value={tokenBalance}
                symbol={displaySymbol}
                isBalance
                formatStyle="compact-balance"
                tokenDecimals={token?.decimals}
            />
        );

    const badges = <EarnRateBadge rateKind="apy" rate={apy} />;

    return (
        <EarnPositionCard
            icon={icon}
            label={vaultName}
            account={account}
            fiatAmount={fiatAmount}
            cryptoAmount={cryptoAmount}
            badges={badges}
            onClick={onPositionCardClick}
        />
    );
};
