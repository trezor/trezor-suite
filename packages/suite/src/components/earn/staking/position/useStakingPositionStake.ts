import { events, injectDesktopAnalytics } from '@suite/analytics';
import { type TranslationKey } from '@suite/intl';
import { openDeferredModal, openModal } from '@suite/modal';
import { gotoThunk } from '@suite/router';
import { hasEnoughBalanceForStaking, useStakingAccess } from '@suite-common/earn-staking';
import {
    getStakingEarningAmount,
    isStakingPositionActive,
} from '@suite-common/earn-staking-common';
import { EarnFlow } from '@suite-common/suite-types/src/staking';
import { getTradingPrefilledFromAccountData, tradingActions } from '@suite-common/trading';
import { selectTronStakeSession, tronStakeActions } from '@suite-common/wallet-core';
import { isPositiveBalance } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch, injectGetState } from '@trezor/redux-utils';

import { openStakingFlowThunk } from '#src/actions/wallet/stake/openStakingFlowThunk';
import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';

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
    const { account, descriptor, position, isRegionRestricted } = useStakingPositionDetail();
    const { analytics, dispatch, getState } = useServices(
        injectDesktopAnalytics,
        injectDispatch,
        injectGetState,
    );

    const access = useStakingAccess(descriptor.id);
    const { message: stakeMessageContent } = useStakingOperationSwitch(descriptor.id, 'stake');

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

    const onStakeClick = async () => {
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

        const isFirstStake = position === null || !isStakingPositionActive(position);

        if (isFirstStake && !isRegionRestricted) {
            dispatch(
                openModal({ type: 'tron-stake-in-a-nutshell', actionType: 'continue', account }),
            );
        } else {
            // A first freeze needs consent but skips the intro promoting voting rewards.
            if (
                isFirstStake &&
                !(await dispatch(openDeferredModal({ type: 'tron-stake-consent' })))
            ) {
                return;
            }

            // Freeze starts a new session if a previous freeze was left at the voting step.
            const session = selectTronStakeSession(getState(), account.key, 'stake');
            if (
                isRegionRestricted &&
                session.step === 'vote' &&
                !session.isSubmitting &&
                !session.pendingTxid
            ) {
                dispatch(tronStakeActions.reset({ accountKey: account.key, flow: 'stake' }));
            }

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
