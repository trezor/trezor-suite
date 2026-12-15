import { memo } from 'react';
import { useSelector } from 'react-redux';

import { BaseCurrencyValue } from '@suite/amount';
import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { gotoThunk } from '@suite/router';
import { type AssetFiatBalance } from '@suite-common/assets';
import {
    type StakingDeviceRootState,
    selectStakeableStakingProductDescriptorBySymbol,
} from '@suite-common/earn-staking';
import {
    Feature,
    type MessageSystemRootState,
    selectIsFeatureDisabled,
} from '@suite-common/message-system';
import { type NetworksRootState } from '@suite-common/networks';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type TokenDefinitionsRootState,
    selectCoinDefinitions,
} from '@suite-common/token-definitions';
import {
    type TradingRootState,
    selectIsTradingBuyAvailableForNetworkSymbol,
} from '@suite-common/trading';
import { type Network } from '@suite-common/wallet-config';
import { useDisplayBaseCurrency } from '@suite-common/wallet-core';
import { type Account, type RatesByKey } from '@suite-common/wallet-types';
import { type AmountUnit, isPositiveBalance, isTestnet } from '@suite-common/wallet-utils';
import type { BaseCurrencyCode, TokenInfo } from '@trezor/blockchain-link-types';
import { Column, Icon, IconButton, Row, Table, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ArrowRightIcon, WarningIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { AmountUnitSwitchWrapper } from '#src/components/suite/AmountUnitSwitchWrapper';
import { CoinBalance } from '#src/components/suite/CoinBalance';
import { PriceTicker } from '#src/components/suite/Ticker/PriceTicker';
import { TrendTicker } from '#src/components/suite/Ticker/TrendTicker';
import { TokenIconSetWrapper } from '#src/components/wallet/TokenIconSetWrapper';

import { AssetActionButton } from '../AssetActionButton';
import { AssetCoinLogo } from '../AssetCoinLogo';
import { AssetCoinName } from '../AssetCoinName';
import { selectDashboardAssetStakingAmount } from '../assetsViewSelectors';
import { getAssetTokensData } from '../assetsViewUtils';
import { AssetStakingRow } from './AssetStakingRow';
import { AssetTableExtraRowsSection as Section } from './AssetTableExtraRowsSection';
import { AssetTokenRow } from './AssetTokenRow';

export interface AssetTableRowProps {
    deviceKey: DeviceKey | undefined;
    network: Network;
    failed: boolean;
    assetNativeCryptoBalance: AmountUnit;
    assetTokens: TokenInfo[];
    assetsFiatBalances: AssetFiatBalance[];
    accounts: Account[];
    baseCurrencyCode: BaseCurrencyCode;
    currentFiatRates?: RatesByKey;
}

export const AssetRow = memo(
    ({
        deviceKey,
        network,
        failed,
        assetNativeCryptoBalance,
        assetTokens,
        assetsFiatBalances,
        baseCurrencyCode,
        currentFiatRates,
        accounts,
    }: AssetTableRowProps) => {
        const { symbol } = network;
        const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
        const { shallDisplayBaseCurrency } = useDisplayBaseCurrency(symbol);

        const handleRowClick = () => {
            dispatch(
                gotoThunk({
                    routeName: 'wallet-index',
                    params: {
                        symbol,
                        accountIndex: 0,
                        accountType: 'normal',
                    },
                }),
            );
        };
        const coinDefinitions = useSelector((state: TokenDefinitionsRootState) =>
            selectCoinDefinitions(state, network.symbol),
        );
        const isRegionRestricted = useSelector(selectIsRegionRestricted);
        const isBuyDisabled = useSelector((state: MessageSystemRootState) =>
            selectIsFeatureDisabled(state, Feature.trading.buy),
        );
        const isBuyAvailable = useSelector((state: TradingRootState & NetworksRootState) =>
            selectIsTradingBuyAvailableForNetworkSymbol(state, symbol),
        );

        const isStakeNetwork = useSelector(
            (state: StakingDeviceRootState) =>
                selectStakeableStakingProductDescriptorBySymbol(state, symbol) !== null,
        );
        const assetStakingBalance = useSelector((state: StakingDeviceRootState) =>
            selectDashboardAssetStakingAmount(state, symbol, deviceKey),
        );
        const shouldRenderStakingRow = isPositiveBalance(assetStakingBalance);

        const { tokensFiatBalance, shouldRenderTokenRow } = getAssetTokensData(
            assetTokens,
            symbol,
            baseCurrencyCode,
            coinDefinitions,
            currentFiatRates,
        );

        const onStakeButtonClick = () => {
            analytics.report({
                type: events.stakingNavigateEvent.name,
                payload: {
                    action: 'navigate',
                    from: 'dashboard/assets',
                    networkSymbol: symbol,
                },
            });
        };

        const onBuyButtonClick = () => {
            analytics.report({
                type: events.tradeNavigateEvent.name,
                payload: {
                    action: 'navigate',
                    type: 'buy',
                    from: 'dashboard/assets',
                    networkSymbol: symbol,
                },
            });
        };

        return (
            <>
                <Table.Row onClick={handleRowClick} data-testid={`@dashboard/asset-item/${symbol}`}>
                    <Table.Cell align="center">
                        <Section
                            $dashedLinePosition={
                                shouldRenderStakingRow || shouldRenderTokenRow
                                    ? 'middleToBottom'
                                    : undefined
                            }
                        >
                            <AssetCoinLogo
                                symbol={symbol}
                                assetsFiatBalances={assetsFiatBalances}
                            />
                        </Section>
                    </Table.Cell>
                    <Table.Cell padding={{ left: 0 }}>
                        <AssetCoinName deviceKey={deviceKey} network={network} />
                    </Table.Cell>
                    <Table.Cell>
                        {!failed ? (
                            <Column
                                alignItems="flex-start"
                                justifyContent="center"
                                gap={2}
                                data-testid={`@dashboard/asset/${symbol}/fiat-amount`}
                            >
                                <BaseCurrencyValue
                                    amount={assetNativeCryptoBalance}
                                    symbol={symbol}
                                />

                                {!assetNativeCryptoBalance.eq(0) && (
                                    <Text
                                        typographyStyle="body-sm"
                                        intent="neutral"
                                        priority="secondary"
                                    >
                                        <AmountUnitSwitchWrapper symbol={symbol}>
                                            <CoinBalance
                                                value={assetNativeCryptoBalance}
                                                symbol={symbol}
                                            />
                                        </AmountUnitSwitchWrapper>
                                    </Text>
                                )}
                            </Column>
                        ) : (
                            <Text intent="critical" typographyStyle="body-sm" textWrap="nowrap">
                                <Row gap={4}>
                                    <Icon as={WarningIcon} intent="critical" size={14} />
                                    <Translation id="TR_DASHBOARD_ASSET_FAILED" />
                                </Row>
                            </Text>
                        )}
                    </Table.Cell>
                    <Table.Cell align="end" data-testid="@dashboard/asset/exchange-rate">
                        {shallDisplayBaseCurrency && <PriceTicker symbol={symbol} />}
                    </Table.Cell>

                    <Table.Cell data-testid="@dashboard/asset/week-change">
                        {shallDisplayBaseCurrency && <TrendTicker symbol={symbol} />}
                    </Table.Cell>
                    <Table.Cell align="end" colSpan={2}>
                        <Row gap={16}>
                            {isStakeNetwork && (
                                <AssetActionButton
                                    deviceKey={deviceKey}
                                    symbol={symbol}
                                    onClick={onStakeButtonClick}
                                    routeName="earn-staking-position"
                                >
                                    <Translation id="TR_STAKE_STAKE" />
                                </AssetActionButton>
                            )}

                            {!isTestnet(symbol) &&
                                !isRegionRestricted &&
                                !isBuyDisabled &&
                                isBuyAvailable && (
                                    <AssetActionButton
                                        deviceKey={deviceKey}
                                        symbol={symbol}
                                        routeName="wallet-trading-buy"
                                        data-testid={`@dashboard/asset/${symbol}/buy-button`}
                                        onClick={onBuyButtonClick}
                                    >
                                        <Translation id="TR_BUY_BUY" />
                                    </AssetActionButton>
                                )}
                            <IconButton
                                icon={ArrowRightIcon}
                                intent="neutral"
                                priority="secondary"
                                tooltip={{ content: <Translation id="TR_SHOW_MORE" /> }}
                            />
                        </Row>
                    </Table.Cell>
                </Table.Row>
                {shouldRenderStakingRow && (
                    <AssetStakingRow
                        stakingTotalBalance={assetStakingBalance}
                        symbol={symbol}
                        shouldRenderTokenRow={shouldRenderTokenRow}
                    />
                )}
                {shouldRenderTokenRow && tokensFiatBalance && (
                    <AssetTokenRow
                        tokenIconSetWrapper={
                            <TokenIconSetWrapper accounts={accounts} symbol={network.symbol} />
                        }
                        network={network}
                        tokensDisplayFiatBalance={tokensFiatBalance.toFixed()}
                    />
                )}
            </>
        );
    },
);
