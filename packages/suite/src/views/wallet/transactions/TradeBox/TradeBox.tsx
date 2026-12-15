import { AssetSymbol } from '@suite/assets';
import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { type DeviceKey } from '@suite-common/suite-types';
import { getNetworkDisplaySymbolName } from '@suite-common/wallet-config';
import { useDisplayBaseCurrency } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Card, Flex, InfoItem, Row, Text } from '@trezor/components';
import { hasBitcoinOnlyFirmware } from '@trezor/device-utils';
import { TokenIcon } from '@trezor/product-components';

import { DashboardSection } from '#src/components/dashboard/DashboardSection';
import { YieldBadge } from '#src/components/earn/YieldBadge/YieldBadge';
import { AssetDetailLink } from '#src/components/suite/AssetDetailLink/AssetDetailLink';
import { PriceTicker } from '#src/components/suite/Ticker/PriceTicker';
import { TrendTicker } from '#src/components/suite/Ticker/TrendTicker';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useSelector } from '#src/hooks/suite/useSelector';

import { TradeBoxActionButton } from './TradeBoxActionButton';
import { WrapNativeTokenButton } from './WrapNativeTokenButton';
import { useTradeBoxEarnOptions } from './hooks/useTradeBoxEarnOptions';

type TradeBoxProps = {
    account: Account;
    deviceKey: DeviceKey | undefined;
};

export const TradeBox = ({ account, deviceKey }: TradeBoxProps) => {
    const { isBelowTablet, isBelowMobile } = useLayoutSize();
    const { device } = useDevice(deviceKey);
    const { shallDisplayBaseCurrency } = useDisplayBaseCurrency(account.symbol);
    const { hasEarnOption, yieldBadge } = useTradeBoxEarnOptions(account);
    const isRegionRestricted = useSelector(selectIsRegionRestricted);

    return (
        <DashboardSection>
            <Card>
                <Flex
                    direction={isBelowTablet ? 'column' : 'row'}
                    flexWrap="wrap"
                    justifyContent={isBelowTablet ? 'flex-start' : 'space-between'}
                    gap={20}
                >
                    <Flex
                        direction={isBelowMobile ? 'column' : 'row'}
                        gap={isBelowMobile ? 16 : 40}
                    >
                        <AssetDetailLink deviceKey={deviceKey} symbol={account.symbol} gap={12}>
                            <TokenIcon size={40} networkSymbol={account.symbol} showNetworkIcon />
                            <InfoItem
                                label={getNetworkDisplaySymbolName(account.symbol)}
                                typographyStyle="body-md-strong"
                                intent="neutral"
                                priority="primary"
                                gap={0}
                                width="fit-content"
                            >
                                <Text
                                    intent="neutral"
                                    priority="secondary"
                                    typographyStyle="body-sm"
                                >
                                    <AssetSymbol networkSymbol={account.symbol} />
                                </Text>
                            </InfoItem>
                        </AssetDetailLink>
                        {shallDisplayBaseCurrency ? (
                            <>
                                <InfoItem
                                    label={<Translation id="TR_EXCHANGE_RATE" />}
                                    width="fit-content"
                                >
                                    <PriceTicker
                                        symbol={account.symbol}
                                        showLoadingSkeleton={true}
                                    />
                                </InfoItem>
                                <InfoItem
                                    label={<Translation id="TR_7D_CHANGE" />}
                                    width="fit-content"
                                >
                                    <TrendTicker
                                        symbol={account.symbol}
                                        showLoadingSkeleton={true}
                                    />
                                </InfoItem>
                            </>
                        ) : null}
                        {yieldBadge && (
                            <Row alignItems="center">
                                <YieldBadge
                                    rate={yieldBadge.rate}
                                    rateKind={yieldBadge.rateKind}
                                    variant="promo"
                                    account={account}
                                    vaultId={yieldBadge.vaultId}
                                    analyticsFrom="account-tradebox"
                                />
                            </Row>
                        )}
                    </Flex>
                    <Row gap={12}>
                        {hasEarnOption && (
                            <TradeBoxActionButton account={account} type="earn">
                                <Translation id="TR_EARN" />
                            </TradeBoxActionButton>
                        )}
                        {!isRegionRestricted && (
                            <>
                                <TradeBoxActionButton account={account} type="buy">
                                    <Translation id="TR_NAV_BUY" />
                                </TradeBoxActionButton>
                                <TradeBoxActionButton
                                    account={account}
                                    type="sell"
                                    isDisabled={account.empty}
                                >
                                    <Translation id="TR_NAV_SELL" />
                                </TradeBoxActionButton>
                            </>
                        )}
                        {!hasBitcoinOnlyFirmware(device) && !isRegionRestricted && (
                            <TradeBoxActionButton
                                account={account}
                                type="exchange"
                                isDisabled={account.empty}
                            >
                                <Translation id="TR_TRADING_SWAP" />
                            </TradeBoxActionButton>
                        )}
                        <WrapNativeTokenButton account={account} deviceKey={deviceKey} />
                    </Row>
                </Flex>
            </Card>
        </DashboardSection>
    );
};
