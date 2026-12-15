import { useSelector } from 'react-redux';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { gotoThunk } from '@suite/router';
import { selectShouldAnimateLoadingSkeleton } from '@suite/ui-animations';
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
import { type AmountUnit, isPositiveBalance } from '@suite-common/wallet-utils';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { Card, Column, Icon, InfoItem, Note, Row, Skeleton, Text } from '@trezor/components';
import { type TokenInfo } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { ArrowRightIcon, WarningIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { AmountUnitSwitchWrapper } from '#src/components/suite/AmountUnitSwitchWrapper';
import { CoinBalance } from '#src/components/suite/CoinBalance';
import { PriceTicker } from '#src/components/suite/Ticker/PriceTicker';
import { TrendTicker } from '#src/components/suite/Ticker/TrendTicker';
import { FiatHeader } from '#src/components/wallet/FiatHeader';

import { AssetActionButton } from '../AssetActionButton';
import { selectDashboardAssetStakingAmount } from '../assetsViewSelectors';
import { getAssetTokensData } from '../assetsViewUtils';
import { AssetCardInfo, AssetCardInfoSkeleton } from './AssetCardInfo';
import { AssetCardTokensAndStakingInfo } from './AssetCardTokensAndStakingInfo';

type AmountComponentProps = {
    failed: boolean;
    cryptoValue: AmountUnit;
    symbol: NetworkSymbol;
    localCurrency: BaseCurrencyCode;
    shallDisplayBaseCurrency: boolean;
};

const AmountComponent = ({ failed, cryptoValue, symbol, localCurrency }: AmountComponentProps) =>
    !failed ? (
        <Column gap={4}>
            <Row data-testid={`@dashboard/asset/${symbol}/fiat-amount`}>
                <FiatHeader
                    symbol={symbol}
                    amount={cryptoValue}
                    size="medium"
                    localCurrency={localCurrency}
                />
            </Row>
            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                <AmountUnitSwitchWrapper symbol={symbol}>
                    <CoinBalance value={cryptoValue} symbol={symbol} />
                </AmountUnitSwitchWrapper>
            </Text>
        </Column>
    ) : (
        <Note intent="critical" icon={WarningIcon}>
            <Translation id="TR_DASHBOARD_ASSET_FAILED" />
        </Note>
    );

type AssetCardProps = {
    deviceKey: DeviceKey | undefined;
    network: Network;
    failed: boolean;
    cryptoValue: AmountUnit;
    assetsFiatBalances: AssetFiatBalance[];
    assetTokens: TokenInfo[];
    index?: number;
    localCurrency: BaseCurrencyCode;
    currentFiatRates?: RatesByKey;
    accounts: Account[];
};

export const AssetCard = ({
    deviceKey,
    network,
    failed,
    cryptoValue,
    assetsFiatBalances,
    assetTokens,
    index,
    localCurrency,
    currentFiatRates,
    accounts,
}: AssetCardProps) => {
    const { symbol } = network;
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { shallDisplayBaseCurrency } = useDisplayBaseCurrency(symbol);

    const handleCardClick = () => {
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
        selectCoinDefinitions(state, symbol),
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
        localCurrency,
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
        <Card
            paddingType="none"
            onClick={handleCardClick}
            data-testid={`@dashboard/asset-item/${symbol}`}
        >
            <Column
                justifyContent="space-between"
                height="100%"
                gap={20}
                padding={{ bottom: 12, horizontal: 12, top: 20 }}
            >
                <Column gap={40} flex="1" margin={{ horizontal: 8 }}>
                    <Row justifyContent="space-between">
                        <AssetCardInfo
                            deviceKey={deviceKey}
                            network={network}
                            assetsFiatBalances={assetsFiatBalances}
                            index={index}
                        />
                        <Icon size={16} as={ArrowRightIcon} isDisabled={true} />
                    </Row>
                    <AmountComponent
                        symbol={symbol}
                        failed={failed}
                        localCurrency={localCurrency}
                        cryptoValue={cryptoValue}
                        shallDisplayBaseCurrency={shallDisplayBaseCurrency}
                    />
                </Column>
                {(shouldRenderStakingRow || shouldRenderTokenRow) && (
                    <AssetCardTokensAndStakingInfo
                        symbol={symbol}
                        tokensFiatBalance={tokensFiatBalance?.toString() ?? null}
                        assetStakingBalance={assetStakingBalance}
                        shouldRenderStaking={shouldRenderStakingRow}
                        shouldRenderTokens={shouldRenderTokenRow}
                        accounts={accounts}
                    />
                )}
                {shallDisplayBaseCurrency && (
                    <Card data-testid="@dashboard/asset/bottom-info" type="contrast">
                        <Row justifyContent="space-between" flexWrap="wrap" gap={16}>
                            <InfoItem
                                data-testid="@dashboard/asset/exchange-rate"
                                label={<Translation id="TR_EXCHANGE_RATE" />}
                                flex="0"
                            >
                                <PriceTicker symbol={symbol} />
                            </InfoItem>
                            <InfoItem
                                data-testid="@dashboard/asset/week-change"
                                label={<Translation id="TR_7D_CHANGE" />}
                                flex="0"
                            >
                                <TrendTicker symbol={symbol} />
                            </InfoItem>

                            <Row gap={8}>
                                {isStakeNetwork && (
                                    <AssetActionButton
                                        deviceKey={deviceKey}
                                        symbol={symbol}
                                        data-testid={`@dashboard/asset/${symbol}/stake-button`}
                                        onClick={onStakeButtonClick}
                                        routeName="earn-staking-position"
                                    >
                                        <Translation id="TR_STAKE_STAKE" />
                                    </AssetActionButton>
                                )}

                                {!isRegionRestricted && !isBuyDisabled && isBuyAvailable && (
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
                            </Row>
                        </Row>
                    </Card>
                )}
            </Column>
        </Card>
    );
};

export const AssetCardSkeleton = (props: { animate?: boolean }) => {
    const shouldAnimate = useSelector(selectShouldAnimateLoadingSkeleton);
    const animate = props.animate ?? shouldAnimate;

    return (
        <Card>
            <Column gap={40} flex="1" margin={8}>
                <Row justifyContent="space-between">
                    <AssetCardInfoSkeleton animate={animate} />
                </Row>
                <Column gap={4}>
                    <Skeleton animate={animate} width={95} height={32} />
                    <Skeleton animate={animate} width={50} height={16} />
                </Column>
            </Column>
            <Card type="contrast">
                <Skeleton animate={animate} width="100%" height={40} />
            </Card>
        </Card>
    );
};
