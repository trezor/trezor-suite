import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { events } from '@suite-common/analytics';
import { useFormatters } from '@suite-common/formatters';
import {
    type AccountsRootState,
    type YieldListItem,
    selectAccountByKey,
} from '@suite-common/wallet-core';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { Text } from '@suite-native/atoms';
import { useYieldDetailNavigation } from '@suite-native/earn';
import {
    CompactCryptoAmountFormatter,
    CompactTokenAmountFormatter,
    asDecimalTokenAmount,
} from '@suite-native/formatters';
import { Translation } from '@suite-native/intl';
import { selectIsRegionRestricted } from '@suite-native/regions';
import { TokenIcon } from '@suite-native/tokens';
import { useServices } from '@trezor/dependency-injection';
import { isWrappedNativeToken } from '@trezor/network-ethereum-suite-common';

import { ApyValue } from '../earn/ApyValue';
import { EarnAccountCardLayout } from '../earn/EarnAccountCardLayout';

type YieldPositionCardProps = {
    item: YieldListItem;
    onClose: () => void;
};

export const YieldPositionCard = ({ item, onClose }: YieldPositionCardProps) => {
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const { PercentageFormatter, NetworkNameFormatter } = useFormatters();
    const { analytics } = useServices(injectNativeAnalytics);
    const { navigateToYieldDetail } = useYieldDetailNavigation();

    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, item.accountKey),
    );

    const onPress = useCallback(() => {
        onClose();

        analytics.report({
            type: events.yieldNavigateEvent.name,
            payload: {
                from: 'earn-dashboard',
                to: 'vault-detail',
                networkSymbol: item.networkSymbol,
                vaultId: item.yieldId,
                action: 'continue',
            },
        });

        navigateToYieldDetail({
            accountKey: item.accountKey,
            tokenContract: item.contractAddress,
        });
    }, [
        analytics,
        item.networkSymbol,
        item.yieldId,
        item.accountKey,
        item.contractAddress,
        onClose,
        navigateToYieldDetail,
    ]);

    return (
        <EarnAccountCardLayout
            accountKey={item.accountKey}
            icon={
                <TokenIcon
                    networkSymbol={item.networkSymbol}
                    contractAddress={item.tokenContractAddress}
                    size="small"
                    showNetworkIcon
                    wrappedTokenIcon="network"
                />
            }
            title={item.vaultName}
            description={
                <Text variant="body-sm" color="contentSecondary">
                    {account?.accountLabel || <NetworkNameFormatter value={item.networkSymbol} />}
                </Text>
            }
            value={
                isWrappedNativeToken(item.networkSymbol, item.tokenContractAddress) ? (
                    <CompactCryptoAmountFormatter
                        value={item.tokenBalance ?? '0'}
                        symbol={item.networkSymbol}
                        isBalance={true}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        variant="body-md"
                        color="contentPrimary"
                    />
                ) : (
                    <CompactTokenAmountFormatter
                        networkSymbol={item.networkSymbol}
                        contractAddress={item.tokenContractAddress}
                        value={asDecimalTokenAmount(item.tokenBalance ?? '0')}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        variant="body-md"
                        color="contentPrimary"
                    />
                )
            }
            valueDescription={
                !isRegionRestricted &&
                item.apy != null && (
                    <Text variant="body-sm" color="contentSecondary">
                        {!isApyAvailable(item.apy) ? (
                            <ApyValue apy={null} withLabel />
                        ) : (
                            <Translation
                                id="earn.apyPercentage"
                                values={{ apy: PercentageFormatter.format(item.apy) }}
                            />
                        )}
                    </Text>
                )
            }
            onPress={onPress}
        />
    );
};
