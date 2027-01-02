import {
    AccountNotExists,
    EarnLayoutFallback,
    YieldClaim,
    YieldClaimPageHeader,
    useEarnRouteAccount,
    useLayout,
} from '@trezor/suite';

export const EarnClaimPage = () => {
    const { account, routeParams, fallback } = useEarnRouteAccount();

    useLayout('Earn', <YieldClaimPageHeader account={account} />);

    if (!routeParams) {
        return <AccountNotExists />;
    }

    if (!account) {
        return <EarnLayoutFallback layoutState={fallback} />;
    }

    return <YieldClaim account={account} />;
};
