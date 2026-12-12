import { useSelector } from 'react-redux';

import { BaseCurrencyValue } from '@suite/amount';
import { events, injectDesktopAnalytics } from '@suite/analytics';
import { gotoThunk } from '@suite/router';
import { formatStakingAmount, useStakingRate } from '@suite-common/earn-staking';
import {
    type StakingPosition,
    type StakingProductDescriptor,
    getStakingPositionAmount,
} from '@suite-common/earn-staking-common';
import { useFormatters } from '@suite-common/formatters';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { TokenIcon } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { EarnPositionCard } from '../EarnPositionCard';
import { StakingPositionBadges } from './StakingPositionBadges';

type StakingPositionCardProps = {
    position: StakingPosition;
    descriptor: StakingProductDescriptor;
    accountKey: AccountKey;
};

export const StakingPositionCard = ({
    position,
    descriptor,
    accountKey,
}: StakingPositionCardProps) => {
    const { name: productName, networkSymbol, rateKind } = descriptor;

    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { CryptoAmountFormatter } = useFormatters();

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    const stakingBalance = formatStakingAmount({
        amount: getStakingPositionAmount(position),
        networkSymbol,
    });

    const { rate, isPending: isRatePending } = useStakingRate({
        productId: descriptor.id,
        accountKey,
    });

    const onPositionCardClick = () => {
        if (!account) return;

        analytics.report({
            type: events.stakingNavigateEvent.name,
            payload: { action: 'navigate', from: 'earn-positions', networkSymbol: account.symbol },
        });
        dispatch(
            gotoThunk({
                routeName: 'earn-staking-position',
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                    productId: descriptor.id,
                },
            }),
        );
    };

    if (!account) return null;

    const icon = <TokenIcon networkSymbol={networkSymbol} size={40} />;

    const fiatAmount = <BaseCurrencyValue amount={stakingBalance} symbol={account.symbol} />;

    const cryptoAmount = (
        <CryptoAmountFormatter
            value={stakingBalance}
            symbol={account.symbol}
            isBalance
            withSymbol
            formatStyle="compact-balance"
        />
    );

    const badges = (
        <StakingPositionBadges
            accountKey={accountKey}
            position={position}
            descriptor={descriptor}
            rate={isRatePending ? undefined : rate}
            rateKind={rateKind}
        />
    );

    return (
        <EarnPositionCard
            icon={icon}
            label={productName}
            account={account}
            fiatAmount={fiatAmount}
            cryptoAmount={cryptoAmount}
            badges={badges}
            onClick={onPositionCardClick}
        />
    );
};
