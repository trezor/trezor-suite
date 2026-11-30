import { selectFullSelectedAccount } from '@suite/account';
import { Translation } from '@suite/intl';
import { hasNetworkFeatures, isStakingNetworkType } from '@suite-common/wallet-utils';
import { WarningIcon } from '@trezor/icons';
import {
    AccountExceptionLayout,
    AdaStakingDashboard,
    EthStakingDashboard,
    SolStakingDashboard,
    TronStakingDashboard,
    WalletLayout,
    useSelector,
} from '@trezor/suite';

const stakingDashboards = {
    cardano: AdaStakingDashboard,
    ethereum: EthStakingDashboard,
    solana: SolStakingDashboard,
    tron: TronStakingDashboard,
};

export const WalletStakingPage = () => {
    const selectedAccount = useSelector(selectFullSelectedAccount);

    if (selectedAccount.status !== 'loaded') {
        return <WalletLayout title="TR_EARN_STAKING" account={selectedAccount} />;
    }

    const { account, network } = selectedAccount;
    if (hasNetworkFeatures(account, 'staking') && isStakingNetworkType(account.networkType)) {
        const Dashboard = stakingDashboards[account.networkType];

        return (
            <WalletLayout
                title="TR_EARN_STAKE_TOKEN"
                titleValues={{ symbol: network.displaySymbol }}
                account={selectedAccount}
            >
                <Dashboard account={account} />
            </WalletLayout>
        );
    }

    return (
        <WalletLayout title="TR_EARN_STAKING" account={selectedAccount}>
            <AccountExceptionLayout
                title={<Translation id="TR_STAKING_IS_NOT_SUPPORTED" />}
                icon={WarningIcon}
                iconVariant="warning"
            />
        </WalletLayout>
    );
};
