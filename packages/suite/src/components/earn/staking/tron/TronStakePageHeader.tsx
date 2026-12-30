import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { goBackThunk, selectRouteName, selectSettingsBackRoute } from '@suite/router';
import {
    getStakingCurrentStep,
    getStakingSessionKey,
    selectStakingAccountShownProductDescriptor,
    selectStakingSession,
} from '@suite-common/earn-staking';
import { type Account } from '@suite-common/wallet-types';
import { Box } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import { EarnAccountPageHeader } from '#src/components/earn/common/EarnAccountPageHeader';
import { EarnHowItWorksButton } from '#src/components/earn/common/EarnHowItWorksButton';
import { TRON_FLOW_BY_ROUTE } from '#src/constants/suite/staking';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useSelector } from '#src/hooks/suite/useSelector';

type TronStakePageHeaderProps = {
    account?: Account;
};

export const TronStakePageHeader = ({ account }: TronStakePageHeaderProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { isBelowMobile } = useLayoutSize();
    const previousRoute = useSelector(selectSettingsBackRoute);
    const routeName = useSelector(selectRouteName);

    const flow = routeName ? TRON_FLOW_BY_ROUTE[routeName] : undefined;
    // A session with no step left is the summary of a finished flow, which leaving does not close.
    const isFlowComplete = useSelector(state => {
        if (!account || !flow) return false;

        const productId = selectStakingAccountShownProductDescriptor(state, account.key)?.id;

        if (productId === undefined) return false;

        const session = selectStakingSession(
            state,
            getStakingSessionKey({ accountKey: account.key, productId, operation: flow }),
        );

        return session !== null && getStakingCurrentStep(session) === null;
    });

    const reportFlowClose = () => {
        if (!account || !flow || isFlowComplete) {
            return;
        }

        const payload = { action: 'close', networkSymbol: account.symbol } as const;

        switch (flow) {
            case 'stake':
                analytics.report({
                    type: events.stakingStakeEvent.name,
                    payload: { ...payload, step: 'stake-form-modal' },
                });
                break;
            case 'vote':
                analytics.report({
                    type: events.stakingUpdateProviderEvent.name,
                    payload: { ...payload, step: 'stake-form-modal' },
                });
                break;
            case 'unstake':
                analytics.report({
                    type: events.stakingUnstakeEvent.name,
                    payload: { ...payload, step: 'unstake-form-modal' },
                });
                break;
            case 'withdraw':
                analytics.report({
                    type: events.stakingUnstakeEvent.name,
                    payload: { ...payload, step: 'withdraw-form-modal' },
                });
                break;
            case 'claim':
                analytics.report({
                    type: events.stakingClaimEvent.name,
                    payload: { ...payload, step: 'claim-form-modal' },
                });
                break;
            default:
                exhaustive(flow);
        }
    };

    const onBackClick = () => {
        reportFlowClose();
        dispatch(
            goBackThunk({
                fallback: { routeName: previousRoute.name, params: previousRoute.params },
            }),
        );
    };

    const onHowItWorksClick = () => {
        dispatch(openModal({ type: 'tron-stake-in-a-nutshell', actionType: 'close' }));
    };

    return (
        <EarnAccountPageHeader
            title={<Translation id="TR_EARN_STAKING" />}
            account={account}
            onBack={onBackClick}
            actions={
                <Box margin={{ left: 'auto' }}>
                    <EarnHowItWorksButton
                        isCompact={isBelowMobile}
                        onClick={onHowItWorksClick}
                        data-testid="@staking/tron-header/how-it-works-button"
                    />
                </Box>
            }
        />
    );
};
