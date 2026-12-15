import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    AccountNotExists,
    TronClaim,
    TronStakePageHeader,
    useEarnRouteAccount,
    useLayout,
    useSelector,
} from '@trezor/suite';

export const EarnTronClaimPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { account } = useEarnRouteAccount();

    useLayout('Earn', <TronStakePageHeader account={account} />);

    if (!account) {
        return <AccountNotExists />;
    }

    return <TronClaim account={account} deviceKey={selectedDeviceKey} />;
};
