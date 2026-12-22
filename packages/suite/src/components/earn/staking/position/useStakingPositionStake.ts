import { events, injectDesktopAnalytics } from '@suite/analytics';
import { type TranslationKey } from '@suite/intl';
import { openModal } from '@suite/modal';
import { selectIsRegionRestricted } from '@suite/regions';
import { gotoThunk } from '@suite/router';
import { hasEnoughBalanceForStaking, useStakingAccess } from '@suite-common/earn-staking';
import {
    getStakingEarningAmount,
    hasUnvaluedLiquidStakingBalance,
    isStakingPositionActive,
} from '@suite-common/earn-staking-common';
import { EarnFlow } from '@suite-common/suite-types/src/staking';
import { getTradingPrefilledFromAccountData, tradingActions } from '@suite-common/trading';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { openStakingFlowThunk } from '#src/actions/wallet/stake/openStakingFlowThunk';
import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';
import { useSelector } from '#src/hooks/suite/useSelector';

import { getStakingEarnProvider } from './getStakingEarnProvider';
import { getStakingPositionOperationState } from './getStakingPositionOperationState';
import { useStakingPositionDetail } from './useStakingPositionDetail';
import { useNavigateToLidoRoute } from '../lido/useNavigateToLidoRoute';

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
    const isLido = descriptor.providerId === 'lido';
    const navigateToLidoRoute = useNavigateToLidoRoute(account);
    const hasStaked =
        position !== null &&
        (hasUnvaluedLiquidStakingBalance(position) ||
            isPositiveBalance(getStakingEarningAmount(position.balances)));

    const {
        availability,
        isFirmwareOutdated,
        isDisabled: isStakeUnavailable,
    } = getStakingPositionOperationState({ position, access, operation: 'stake' });

    // Tron and Lido stake on their own pages; the stake modal of every other product names its
    // provider.
    const earnProvider = getStakingEarnProvider(descriptor.providerId);
    const isStakeDisabled = isStakeUnavailable || (!isTron && !isLido && earnProvider === null);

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

        if (isLido) {
            navigateToLidoRoute('earn-lido-stake');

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

        // The first Tron stake opens the intro. An account that staked before skips it, also while
        // nothing is frozen any more and its TRX only waits in the unfreeze queue.
        if (position !== null && isStakingPositionActive(position)) {
            dispatch(
                gotoThunk({
                    routeName: 'earn-tron-stake',
                    params: {
                        symbol: account.symbol,
                        accountIndex: account.index,
                        accountType: account.accountType,
                    },
                }),
            );
        } else {
            dispatch(
                openModal({ type: 'tron-stake-in-a-nutshell', actionType: 'continue', account }),
            );
        }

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
