import { useSelector } from 'react-redux';

import { type RouteProp, useRoute } from '@react-navigation/native';

import { type DeviceRootState } from '@suite-common/device';
import { useAllYieldOpportunities } from '@suite-common/earn-stablecoin-api';
import {
    type AccountsRootState,
    selectAccountByKey,
    selectDeviceKeyByAccountKey,
} from '@suite-common/wallet-core';
import { type RootStackParamList, type RootStackRoutes, Screen } from '@suite-native/navigation';
import { type TokensRootState, selectAccountTokenInfo } from '@suite-native/tokens';

import { YieldVaultDetailScreenContent } from './YieldVaultDetailScreenContent';
import { EarnPortfolioTrackerGuard } from '../../components/earn/EarnPortfolioTrackerGuard';
import { EarnTransactionList } from '../../components/earn/EarnTransactionList';
import { YieldVaultDetailScreenHeader } from '../../components/yield/YieldVaultDetailScreenHeader';

export const YieldVaultDetailScreen = () => {
    const route = useRoute<RouteProp<RootStackParamList, RootStackRoutes.YieldVaultDetail>>();
    const { accountKey, tokenContract } = route.params;

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );
    const accountDeviceKey = useSelector((state: AccountsRootState & DeviceRootState) =>
        selectDeviceKeyByAccountKey(state, accountKey),
    );

    const yieldToken = useSelector((state: TokensRootState) =>
        selectAccountTokenInfo(state, accountKey, tokenContract),
    );

    const { refetch: refetchYieldOpportunities } = useAllYieldOpportunities();

    if (!account || !yieldToken) return null;

    return (
        <EarnPortfolioTrackerGuard deviceKey={accountDeviceKey}>
            <Screen
                header={
                    <YieldVaultDetailScreenHeader account={account} tokenContract={tokenContract} />
                }
                noHorizontalPadding
                noBottomPadding
                hasBottomInset={false}
                isScrollable={false}
            >
                <EarnTransactionList
                    account={account}
                    onRefresh={refetchYieldOpportunities}
                    listHeaderComponent={
                        <YieldVaultDetailScreenContent
                            account={account}
                            deviceKey={accountDeviceKey}
                            yieldToken={yieldToken}
                        />
                    }
                    filter={{ type: 'yield', vaultContract: tokenContract }}
                />
            </Screen>
        </EarnPortfolioTrackerGuard>
    );
};
