import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    AccountNotExists,
    YieldClaim,
    YieldClaimPageHeader,
    useEarnRouteAccount,
    useLayout,
    useSelector,
} from '@trezor/suite';

export const EarnClaimPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { account } = useEarnRouteAccount();

    useLayout('Earn', <YieldClaimPageHeader account={account} />);

    if (!account) {
        return <AccountNotExists />;
    }

    return <YieldClaim account={account} deviceKey={selectedDeviceKey} />;
};
