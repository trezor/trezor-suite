import { useMemo } from 'react';

import { gotoThunk, selectRouteName } from '@suite/router';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { goToStakingPositionThunk } from '#src/actions/wallet/stake/goToStakingPositionThunk';
import { useReportStakingNavigation } from '#src/components/earn/staking/useReportStakingNavigation';
import { useReportYieldNavigation } from '#src/components/earn/yield/hooks/useReportYieldNavigation';
import { EarnEthBannerView } from '#src/components/wallet/StakingBanner/EarnEthBannerView';
import { StakingBannerView } from '#src/components/wallet/StakingBanner/StakingBannerView';
import { useStakingBanner } from '#src/components/wallet/StakingBanner/useStakingBanner';
import { useSelector } from '#src/hooks/suite/useSelector';

type StakingBannerProps = {
    account: Account;
};

export const StakingBanner = ({ account }: StakingBannerProps) => {
    const { dispatch } = useServices(injectDispatch);
    const reportStakingNavigation = useReportStakingNavigation();
    const reportYieldNavigation = useReportYieldNavigation();
    const routeName = useSelector(selectRouteName);
    const accounts = useMemo(() => [account] as const, [account]);
    const { kind, canStake, earnEthApy, close } = useStakingBanner(accounts);

    if (routeName !== 'wallet-index' || kind === undefined) {
        return null;
    }

    if (kind === 'earnEth') {
        const reportBannerAction = (action: 'continue' | 'cancel') =>
            reportYieldNavigation({
                action,
                from: 'account-banner',
                to: 'earn-dashboard',
                networkSymbol: account.symbol,
            });

        return (
            <EarnEthBannerView
                networkSymbol={account.symbol}
                apy={earnEthApy}
                canStake={canStake}
                onExplore={() => {
                    dispatch(gotoThunk({ routeName: 'suite-earn' }));
                    reportBannerAction('continue');
                }}
                onClose={() => {
                    close();
                    reportBannerAction('cancel');
                }}
            />
        );
    }

    return (
        <StakingBannerView
            accounts={accounts}
            onExplore={() => {
                dispatch(goToStakingPositionThunk({ accountKey: account.key }));
                reportStakingNavigation('account/banner', account.symbol);
            }}
            onClose={() => {
                close();
                reportStakingNavigation('account/banner', account.symbol, 'cancel');
            }}
        />
    );
};
