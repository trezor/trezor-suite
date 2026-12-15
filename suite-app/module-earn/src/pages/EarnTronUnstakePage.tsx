import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    AccountNotExists,
    TronStakePageHeader,
    TronUnstake,
    useEarnRouteAccount,
    useLayout,
    useSelector,
} from '@trezor/suite';

export const EarnTronUnstakePage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { account } = useEarnRouteAccount();

    useLayout('Earn', <TronStakePageHeader account={account} />);

    if (!account) {
        return <AccountNotExists />;
    }

    return <TronUnstake account={account} deviceKey={selectedDeviceKey} />;
};
