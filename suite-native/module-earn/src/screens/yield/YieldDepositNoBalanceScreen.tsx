import { useEffect, useMemo, useRef } from 'react';
import { useSelector } from 'react-redux';

import { type RouteProp, useIsFocused, useRoute } from '@react-navigation/native';

import { events } from '@suite-common/analytics';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { TokenMetadataProvider } from '@suite-common/token';
import { hasYieldDepositableBalance } from '@suite-common/wallet-core';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { useYieldFlowData } from '@suite-native/earn';
import { Translation } from '@suite-native/intl';
import {
    Screen,
    type YieldStackParamList,
    type YieldStackRoutes,
    useNavigateToInitialScreen,
} from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';

import { EarnNoBalanceCard } from '../../components/earn/EarnNoBalanceCard';
import { EarnNoBalanceFooter } from '../../components/earn/EarnNoBalanceFooter';
import { YieldFlowScreenHeader } from '../../components/yield/YieldFlowScreenHeader';
import {
    type EarnNoBalanceAction,
    useEarnNoBalanceActions,
} from '../../hooks/earn/useEarnNoBalanceActions';
import { useNavigateBackAnalytics } from '../../hooks/earn/useNavigateBackAnalytics';
import { useRefreshWrappedNativeTokenOnFocus } from '../../hooks/yield/useRefreshWrappedNativeTokenOnFocus';
import { useStartYieldDepositFlow } from '../../hooks/yield/useStartYieldDepositFlow';
import { yieldFlowDataToTokenMetadataSources } from '../../utils/yield/yieldFlowDataToTokenMetadataSources';

type RouteProps = RouteProp<YieldStackParamList, YieldStackRoutes.YieldDepositNoBalance>;

export const YieldDepositNoBalanceScreen = () => {
    const route = useRoute<RouteProps>();
    const isFocused = useIsFocused();
    const navigateToInitialScreen = useNavigateToInitialScreen();
    const { analytics } = useServices(injectNativeAnalytics);
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);

    const yieldFlowData = useYieldFlowData(route.params);
    const {
        account,
        apy,
        flowData,
        flowKey,
        isWrappedNativeVault,
        resolutionStatus,
        token,
        tokenSymbol,
        vault,
        vaultTokenName,
        wrappedNativeSymbol,
    } = yieldFlowData;

    const { handleStartYieldDepositFlow } = useStartYieldDepositFlow({
        flowData,
        flowKey,
        routeParams: route.params,
        shouldReplaceRoute: true,
    });
    const hasRestartedFlowRef = useRef(false);

    useRefreshWrappedNativeTokenOnFocus({
        accountKey: account?.key,
        isEnabled: isWrappedNativeVault,
    });

    useNavigateBackAnalytics({
        type: events.yieldNavigateEvent.name,
        payload: {
            action: 'cancel',
            from: 'insufficient-balance-screen',
            to: 'insufficient-balance-screen',
            networkSymbol: account?.symbol,
            vaultId: vault?.id,
        },
    });

    const reportActionPress = (action: EarnNoBalanceAction) => {
        analytics.report({
            type: events.yieldInteractionEvent.name,
            payload: {
                element: 'insufficient-funds-banner',
                value: action,
                networkSymbol: account?.symbol,
                vaultId: vault?.id,
            },
        });
    };

    const { handleBuyPress, handleReceivePress, handleSwapPress } = useEarnNoBalanceActions({
        deviceKey: selectedDeviceKey,
        accountKey: route.params.accountKey,
        tokenContract: isWrappedNativeVault ? undefined : route.params.tokenContract,
        onActionPress: reportActionPress,
    });

    const hasDepositableBalance =
        account !== null &&
        hasYieldDepositableBalance({
            account,
            vaultTokenContract: token?.contractAddress ?? null,
        });

    useEffect(() => {
        if (!isFocused || !hasDepositableBalance || hasRestartedFlowRef.current) {
            return;
        }

        hasRestartedFlowRef.current = true;
        void handleStartYieldDepositFlow().then(destination => {
            if (destination !== 'deposit-form') {
                hasRestartedFlowRef.current = false;

                return;
            }

            analytics.report({
                type: events.yieldNavigateEvent.name,
                payload: {
                    action: 'continue',
                    from: 'insufficient-balance-screen',
                    to: destination,
                    networkSymbol: account?.symbol,
                    vaultId: vault?.id,
                },
            });
        });
    }, [
        account?.symbol,
        analytics,
        handleStartYieldDepositFlow,
        hasDepositableBalance,
        isFocused,
        vault?.id,
    ]);

    const tokenMetadataSources = useMemo(
        () => yieldFlowDataToTokenMetadataSources(yieldFlowData),
        [yieldFlowData],
    );

    if (resolutionStatus !== 'resolved') {
        return null;
    }

    const depositSymbol = wrappedNativeSymbol ?? tokenSymbol;

    return (
        <TokenMetadataProvider sources={tokenMetadataSources}>
            <Screen
                header={
                    <YieldFlowScreenHeader
                        account={account}
                        closeAction={navigateToInitialScreen}
                        title={vaultTokenName}
                        tokenContract={route.params.tokenContract}
                    />
                }
                footer={
                    <EarnNoBalanceFooter
                        networkSymbol={account.symbol}
                        contractAddress={
                            isWrappedNativeVault ? undefined : route.params.tokenContract
                        }
                        onBuyPress={handleBuyPress}
                        onReceivePress={handleReceivePress}
                        onSwapPress={handleSwapPress}
                    />
                }
            >
                <EarnNoBalanceCard
                    apy={apy}
                    title={
                        <Translation
                            id="earn.noBalance.yield.title"
                            values={{ tokenSymbol: depositSymbol }}
                        />
                    }
                    subtitle={
                        <Translation
                            id="earn.noBalance.yield.subtitle"
                            values={{ tokenSymbol: depositSymbol }}
                        />
                    }
                />
            </Screen>
        </TokenMetadataProvider>
    );
};
