import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { selectIsRegionRestricted } from '@suite/regions';
import { goBackThunk, selectRouteName, selectSettingsBackRoute } from '@suite/router';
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

import { selectTronStakeFlowStep } from './utils/selectTronStakeFlowStep';

type TronStakePageHeaderProps = {
    account?: Account;
};

export const TronStakePageHeader = ({ account }: TronStakePageHeaderProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { isBelowMobile } = useLayoutSize();
    const previousRoute = useSelector(selectSettingsBackRoute);
    const routeName = useSelector(selectRouteName);

    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const flow = routeName ? TRON_FLOW_BY_ROUTE[routeName] : undefined;
    const flowStep = useSelector(state =>
        account && flow ? selectTronStakeFlowStep(state, account.key, flow) : undefined,
    );

    const reportFlowClose = () => {
        if (!account || !flow || flowStep === 'complete') {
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
            title={
                <Translation
                    id={
                        isRegionRestricted && flow === 'stake'
                            ? 'TR_EARN_TRON_RESOURCES'
                            : 'TR_EARN_STAKING'
                    }
                />
            }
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
