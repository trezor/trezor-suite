import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    AccountNotExists,
    TronStakePageHeader,
    TronVote,
    useEarnRouteAccount,
    useLayout,
    useSelector,
} from '@trezor/suite';

export const EarnTronVotePage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { account } = useEarnRouteAccount();

    useLayout('Earn', <TronStakePageHeader account={account} />);

    if (!account) {
        return <AccountNotExists />;
    }

    return <TronVote key={account.key} account={account} deviceKey={selectedDeviceKey} />;
};
