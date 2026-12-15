import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    AccountNotExists,
    TronStake,
    TronStakePageHeader,
    useEarnRouteAccount,
    useLayout,
    useSelector,
} from '@trezor/suite';

export const EarnTronStakePage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { account } = useEarnRouteAccount();

    useLayout('Earn', <TronStakePageHeader account={account} />);

    if (!account) {
        return <AccountNotExists />;
    }

    return <TronStake key={account.key} account={account} deviceKey={selectedDeviceKey} />;
};
