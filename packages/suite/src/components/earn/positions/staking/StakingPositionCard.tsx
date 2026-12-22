import { useSelector } from 'react-redux';

import { formatStakingAmount, useStakingRate } from '@suite-common/earn-staking';
import {
    type StakingPosition,
    type StakingProductDescriptor,
    getStakingPositionAmount,
    hasUnvaluedLiquidStakingBalance,
} from '@suite-common/earn-staking-common';
import { toTokenAddress } from '@suite-common/tokens';
import {
    type AccountsRootState,
    type EarnListRootState,
    selectAccountByKey,
    selectFiatFromCryptoValue,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { goToStakingPositionThunk } from '#src/actions/wallet/stake/goToStakingPositionThunk';

import { EarnPositionCard } from '../EarnPositionCard';
import { StakingPositionBadges } from './StakingPositionBadges';
import { useReportStakingNavigation } from '../../staking/useReportStakingNavigation';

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

    const { dispatch } = useServices(injectDispatch);
    const reportStakingNavigation = useReportStakingNavigation();

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    const cryptoAmount = hasUnvaluedLiquidStakingBalance(position)
        ? null
        : formatStakingAmount({
              amount: getStakingPositionAmount(position),
              networkSymbol,
          });

    const fiatAmount = useSelector((state: EarnListRootState) =>
        cryptoAmount === null
            ? null
            : selectFiatFromCryptoValue(state, cryptoAmount, networkSymbol),
    );

    const { rate, isPending: isRatePending } = useStakingRate({
        productId: descriptor.id,
        accountKey,
    });

    if (!account) return null;

    const onPositionCardClick = () => {
        reportStakingNavigation('earn-positions', account.symbol);
        dispatch(goToStakingPositionThunk({ accountKey, productId: descriptor.id }));
    };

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
            label={productName}
            iconContractAddress={
                position.details?.kind === 'liquid-token'
                    ? toTokenAddress(position.details.contract)
                    : undefined
            }
            account={account}
            balance={{ cryptoAmount, fiatAmount }}
            badges={badges}
            onClick={onPositionCardClick}
        />
    );
};
