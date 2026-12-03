import { useEffect, useRef } from 'react';

import { injectDesktopAnalytics } from '@suite/analytics';
import { openModal } from '@suite/modal';
import { gotoThunk } from '@suite/router';
import { events } from '@suite-common/analytics';
import {
    type EarnAnalyticsStep,
    EarnFlow,
    type EarnModalAction,
    type EarnProvider,
    type EarnYieldContext,
} from '@suite-common/suite-types/src/staking';
import {
    getEarnOpportunityKey,
    getYieldEarnOpportunityKey,
    selectIsEarnOnboardingConfirmed,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import { earnFlowToEventTypeMap } from '#src/constants/suite/staking';
import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingEarnInANutshellModal } from './StakingEarnInANutshellModal';
import { UpdateEarnInANutshellModal } from './UpdateEarnInANutshellModal';
import { YieldEarnInANutshellModal } from './YieldEarnInANutshellModal';
import { getEarnRouteParams } from '../../utils/getEarnRouteParams';

type EarnInANutshellBaseProps = {
    provider: EarnProvider;
    account: Account;
    actionType?: EarnModalAction;
    yieldContext?: EarnYieldContext;
    onCancel: () => void;
};

type StakingEarnInANutshellModalProps = EarnInANutshellBaseProps & {
    flow: EarnFlow.Stake | EarnFlow.UpdateProvider;
    analyticsStep: Extract<EarnAnalyticsStep, 'staking-dashboard' | 'staking-position'>;
};

type YieldEarnInANutshellModalProps = EarnInANutshellBaseProps & {
    flow: EarnFlow.Yield;
    analyticsStep: Extract<
        EarnAnalyticsStep,
        'earn-dashboard' | 'vault-detail' | 'yield-deposit' | 'yield-withdraw'
    >;
};

type EarnInANutshellModalProps = StakingEarnInANutshellModalProps | YieldEarnInANutshellModalProps;

export const EarnInANutshellModal = ({
    flow,
    provider,
    account,
    analyticsStep,
    actionType,
    yieldContext,
    onCancel,
}: EarnInANutshellModalProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const opportunity =
        flow === EarnFlow.Yield
            ? getYieldEarnOpportunityKey(yieldContext?.vaultAddress)
            : getEarnOpportunityKey({ type: 'staking', provider });
    const isConfirmed = useSelector(state =>
        selectIsEarnOnboardingConfirmed(state, account.key, opportunity),
    );
    // An explicit 'close' action means the modal was opened as info only, never as an entry into
    // the earn flow.
    const shouldSkip = isConfirmed && (!actionType || actionType === 'continue');

    const hasSkipped = useRef(false);

    useEffect(() => {
        if (!shouldSkip || hasSkipped.current) return;
        hasSkipped.current = true;

        onCancel();

        if (flow === EarnFlow.Yield && yieldContext?.vaultAddress) {
            analytics.report({
                type: events.yieldNavigateEvent.name,
                payload: {
                    action: 'continue',
                    from: 'deposit-in-a-nutshell-modal',
                    to: 'deposit-form',
                    networkSymbol: account.symbol,
                    vaultId: yieldContext.id,
                },
            });
            dispatch(
                gotoThunk({
                    routeName: 'earn-yield-deposit',
                    params: getEarnRouteParams({
                        account,
                        vaultAddress: yieldContext.vaultAddress,
                    }),
                }),
            );
        } else if (flow === EarnFlow.Stake || flow === EarnFlow.UpdateProvider) {
            dispatch(openModal({ type: 'stake', flow, account }));
        }
    }, [
        shouldSkip,
        flow,
        yieldContext?.vaultAddress,
        yieldContext?.id,
        onCancel,
        account,
        dispatch,
        analytics,
    ]);

    useEffect(() => {
        switch (flow) {
            case EarnFlow.Stake:
            case EarnFlow.UpdateProvider:
                if (actionType === 'close') break;

                analytics.report({
                    type: earnFlowToEventTypeMap[flow],
                    payload: {
                        action: 'continue',
                        step: analyticsStep,
                        networkSymbol: account.symbol,
                    },
                });
                break;
            case EarnFlow.Yield:
                // analytics are handled directly inside the modal component
                break;
            default:
                exhaustive(flow);
        }
    }, [account.symbol, actionType, analytics, analyticsStep, flow]);

    if (shouldSkip) return null;

    switch (flow) {
        case EarnFlow.Stake:
            return (
                <StakingEarnInANutshellModal
                    account={account}
                    onCancel={onCancel}
                    provider={provider}
                    actionType={actionType}
                    yieldContext={yieldContext}
                />
            );
        case EarnFlow.Yield:
            return (
                <YieldEarnInANutshellModal
                    account={account}
                    onCancel={onCancel}
                    provider={provider}
                    actionType={actionType}
                    yieldContext={yieldContext}
                />
            );
        case EarnFlow.UpdateProvider:
            return (
                <UpdateEarnInANutshellModal
                    account={account}
                    onCancel={onCancel}
                    provider={provider}
                    actionType={actionType}
                    yieldContext={yieldContext}
                />
            );
        default:
            return exhaustive(flow);
    }
};
