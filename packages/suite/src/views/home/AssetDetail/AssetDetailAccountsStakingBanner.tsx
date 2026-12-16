import { gotoThunk } from '@suite/router';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useReportStakingNavigation } from '#src/components/earn/staking/useReportStakingNavigation';
import { useReportYieldNavigation } from '#src/components/earn/yield/hooks/useReportYieldNavigation';
import { EarnEthBannerView } from '#src/components/wallet/StakingBanner/EarnEthBannerView';
import { StakingBannerView } from '#src/components/wallet/StakingBanner/StakingBannerView';
import {
    type StakingBannerAccounts,
    useStakingBanner,
} from '#src/components/wallet/StakingBanner/useStakingBanner';

type AssetDetailAccountsStakingBannerProps = {
    accounts: StakingBannerAccounts;
    isAlreadyStaking: boolean;
};

export const AssetDetailAccountsStakingBanner = ({
    accounts,
    isAlreadyStaking,
}: AssetDetailAccountsStakingBannerProps) => {
    const { dispatch } = useServices(injectDispatch);
    const reportStakingNavigation = useReportStakingNavigation();
    const reportYieldNavigation = useReportYieldNavigation();
    const { kind, earnEthApy, close } = useStakingBanner(accounts);
    const networkSymbol = accounts[0].symbol;

    const goToEarn = () => dispatch(gotoThunk({ routeName: 'suite-earn' }));

    // Staking is not promoted to a user who already stakes the asset; the earn promo still is.
    if (kind === undefined || (kind === 'staking' && isAlreadyStaking)) {
        return null;
    }

    if (kind === 'earnEth') {
        const reportBannerAction = (action: 'continue' | 'cancel') =>
            reportYieldNavigation({
                action,
                from: 'asset-detail-banner',
                to: 'earn-dashboard',
                networkSymbol,
            });

        return (
            <EarnEthBannerView
                networkSymbol={networkSymbol}
                apy={earnEthApy}
                onExplore={() => {
                    goToEarn();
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
                goToEarn();
                reportStakingNavigation('asset-detail/banner', networkSymbol);
            }}
            onClose={() => {
                close();
                reportStakingNavigation('asset-detail/banner', networkSymbol, 'cancel');
            }}
        />
    );
};
