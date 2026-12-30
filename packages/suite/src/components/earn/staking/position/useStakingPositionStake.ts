import { events, injectDesktopAnalytics } from '@suite/analytics';
import { type TranslationKey } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { gotoThunk } from '@suite/router';
import { hasEnoughBalanceForStaking, useStakingAccess } from '@suite-common/earn-staking';
import { getStakingEarningAmount } from '@suite-common/earn-staking-common';
import { EarnFlow } from '@suite-common/suite-types/src/staking';
import { getTradingPrefilledFromAccountData, tradingActions } from '@suite-common/trading';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { openStakingFlowThunk } from '#src/actions/wallet/stake/openStakingFlowThunk';
import { openTronStakeFlowThunk } from '#src/actions/wallet/stake/openTronStakeFlowThunk';
import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';
import { useSelector } from '#src/hooks/suite/useSelector';

import { getStakingEarnProvider } from './getStakingEarnProvider';
import { getStakingPositionOperationState } from './getStakingPositionOperationState';
import { useStakingPositionDetail } from './useStakingPositionDetail';

type UseStakingPositionStakeParams = {
    openFirmwareModal: (featureName: TranslationKey) => void;
};

export type StakingPositionStake = {
    hasStaked: boolean;
    isStakeDisabled: boolean;
    stakeTooltipContent: string | null;
    onStakeClick: () => void;
    /** Below the minimum stake the account buys more instead, where buying is not restricted. */
    isBuyOffered: boolean;
    onBuyClick: () => void;
};

// What a stake control of the position page does, wherever the page places it.
export const useStakingPositionStake = ({
    openFirmwareModal,
}: UseStakingPositionStakeParams): StakingPositionStake => {
    const { account, descriptor, position } = useStakingPositionDetail();
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const access = useStakingAccess(descriptor.id);
    const { message: stakeMessageContent } = useStakingOperationSwitch(descriptor.id, 'stake');
    const isRegionRestricted = useSelector(selectIsRegionRestricted);

    const isTron = descriptor.networkType === 'tron';
    const hasStaked =
        position !== null && isPositiveBalance(getStakingEarningAmount(position.balances));

    const {
        availability,
        isFirmwareOutdated,
        isDisabled: isStakeUnavailable,
    } = getStakingPositionOperationState({ position, access, operation: 'stake' });

    // Tron stakes on its own pages; the stake modal of every other product names its provider.
    const earnProvider = getStakingEarnProvider(descriptor.providerId);
    const isStakeDisabled = isStakeUnavailable || (!isTron && earnProvider === null);

    const stakeTooltipContent = availability === 'withheld' ? stakeMessageContent : null;

    // Short of what a stake takes there is nothing to stake, so the account buys more instead,
    // unless buying is restricted in the region. The offer to earn more reads the same rule.
    const isBuyOffered =
        !hasEnoughBalanceForStaking({
            availableBalance: account.availableBalance,
            limits: descriptor.limits,
        }) && !isRegionRestricted;

    const onBuyClick = () => {
        dispatch(
            tradingActions.setTradingFromPrefilledAccount(
                getTradingPrefilledFromAccountData(account),
            ),
        );
        dispatch(gotoThunk({ routeName: 'wallet-trading-buy' }));

        analytics.report({
            type: events.tradeNavigateEvent.name,
            payload: {
                action: 'navigate',
                type: 'buy',
                from: 'staking-position',
                networkSymbol: account.symbol,
            },
        });
    };

    const onStakeClick = () => {
        if (isStakeDisabled) return;

        if (isFirmwareOutdated) {
            openFirmwareModal('TR_EARN_TRON_STAKE_TITLE');

            return;
        }

        if (!isTron) {
            if (earnProvider === null) return;

            // The modal reports its own steps.
            dispatch(
                openStakingFlowThunk({
                    flow: EarnFlow.Stake,
                    provider: earnProvider,
                    account,
                    analyticsStep: 'staking-position',
                }),
            );

            return;
        }

        dispatch(openTronStakeFlowThunk({ account }));

        analytics.report({
            type: events.stakingStakeEvent.name,
            payload: {
                action: 'continue',
                step: 'staking-position',
                networkSymbol: account.symbol,
            },
        });
    };

    return {
        hasStaked,
        isStakeDisabled,
        stakeTooltipContent,
        onStakeClick,
        isBuyOffered,
        onBuyClick,
    };
};
