import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    AccountNotExists,
    TronStakePageHeader,
    TronWithdraw,
    useEarnRouteAccount,
    useLayout,
    useSelector,
} from '@trezor/suite';

export const EarnTronWithdrawPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { account } = useEarnRouteAccount();

    useLayout('Earn', <TronStakePageHeader account={account} />);

    if (!account) {
        return <AccountNotExists />;
    }

    return <TronWithdraw account={account} deviceKey={selectedDeviceKey} />;
};
