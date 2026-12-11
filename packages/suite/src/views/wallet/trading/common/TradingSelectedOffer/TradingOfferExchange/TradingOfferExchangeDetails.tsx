import { type ExchangeTrade } from 'invity-api';

import { Translation } from '@suite/intl';
import { selectIsMevProtectionFeatureEnabled } from '@suite-common/mev';
import {
    cryptoIdToNetwork,
    getTradeBridgeSpeed,
    getTradeBridgeSpeedOptions,
    selectTradingDisplayComposedFee,
    selectTradingExchangeFormStep,
    selectTradingExchangeInfo,
    selectTradingExchangeReceiveAccountKey,
} from '@suite-common/trading';
import { networksCollection } from '@suite-common/wallet-config';
import { selectIsMevProtectionEnabled } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Card, Column, InfoItem, Text, Tooltip } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

import { BannerPoints } from '#src/components/wallet/WalletLayout/AccountBanners/BannerPoints';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useTradingAssetDecimals } from '#src/hooks/wallet/trading/form/common/useTradingAssetDecimals';
import { type TradingExchangeProvidersInfoProps } from '#src/types/trading/trading';
import { formatCryptoAmountAsAmount } from '#src/views/wallet/trading/common/formatCryptoAmountAsAmount';

import { TradingUtilsProviderKyc } from '../../TradingUtils/TradingUtilsProviderKyc';
import { TradingComposedNetworkFeeInfoItem } from '../TradingInfo/TradingComposedNetworkFeeInfoItem';
import { TradingExchangeBridgeSpeedInfoItem } from '../TradingInfo/TradingExchangeBridgeSpeedInfoItem';
import { TradingExchangeMevProtectionInfoItem } from '../TradingInfo/TradingExchangeMevProtectionInfoItem';
import { TradingExchangeMinimumReceivedInfoItem } from '../TradingInfo/TradingExchangeMinimumReceivedInfoItem';
import { TradingExchangeRateInfoItem } from '../TradingInfo/TradingExchangeRateInfoItem';
import { TradingExchangeSlippageInfoItem } from '../TradingInfo/TradingExchangeSlippageInfoItem';
import { type TradingNetworkFeeInfoItemProps } from '../TradingInfo/TradingNetworkFeeInfoItem';
import { TradingProviderInfoItem } from '../TradingInfo/TradingProviderInfoItem';

type TradingOfferExchangeDetailsProps = {
    isLoading?: boolean;
    isNetworkFeeLoading?: boolean;
    hasNetworkFeeFailed?: boolean;
    account: Account;
    exchangeQuote: ExchangeTrade;
    receiveAmount: string | undefined;
    exchange: string | undefined;
    providers: TradingExchangeProvidersInfoProps;
    networkFeeEdit?: TradingNetworkFeeInfoItemProps['edit'];
};

export const TradingOfferExchangeDetails = ({
    isLoading = false,
    isNetworkFeeLoading = false,
    hasNetworkFeeFailed = false,
    account,
    exchangeQuote,
    receiveAmount,
    exchange,
    providers,
    networkFeeEdit,
}: TradingOfferExchangeDetailsProps) => {
    const formStep = useSelector(selectTradingExchangeFormStep);
    const exchangeInfo = useSelector(selectTradingExchangeInfo);
    const isMevProtectionEnabled = useSelector(selectIsMevProtectionEnabled);
    const isMevProtectionFeatureEnabled = useSelector(selectIsMevProtectionFeatureEnabled);
    const networkFee = useSelector(state => selectTradingDisplayComposedFee(state, exchangeQuote));

    const receiveAccountKey = useSelector(selectTradingExchangeReceiveAccountKey);
    const { getAssetDecimals } = useTradingAssetDecimals();
    const decimals = getAssetDecimals({
        accountKey: receiveAccountKey,
        cryptoId: exchangeQuote.receive,
    });

    const supportedMevProtectionNetworks = networksCollection
        .filter(network => network.features.includes('mev-protection'))
        .map(network => network.name);
    const sendNetwork = exchangeQuote.send ? cryptoIdToNetwork(exchangeQuote.send) : undefined;
    const isMevProtectionSupported = sendNetwork?.features.includes('mev-protection') ?? false;

    const provider =
        providers && exchangeQuote.exchange ? providers[exchangeQuote.exchange] : undefined;
    const providerName = exchange
        ? exchangeInfo?.providerInfos[exchange]?.companyName || exchangeQuote.exchange
        : undefined;
    const rateType = provider?.isFixedRate ? 'fixed' : 'floating';
    const dexSlippage = exchangeQuote.isDex ? exchangeQuote.swapSlippage : undefined;
    const bridgeSpeed = getTradeBridgeSpeed(exchangeQuote);

    const quoteReceiveAmount = new BigNumber(exchangeQuote.receiveStringAmount ?? '');
    const minimumYouGetAmount = formatCryptoAmountAsAmount(
        quoteReceiveAmount.minus(
            quoteReceiveAmount.multipliedBy(exchangeQuote.swapSlippage ?? '').dividedBy(100),
        ),
        quoteReceiveAmount,
        decimals,
    );

    return (
        <>
            <Column gap={8}>
                {dexSlippage !== undefined && (
                    <>
                        <TradingExchangeSlippageInfoItem
                            isEditable
                            slippage={dexSlippage}
                            selectedQuote={exchangeQuote}
                            receiveAmount={receiveAmount}
                        />
                        <TradingExchangeMinimumReceivedInfoItem
                            minimumYouGetAmount={minimumYouGetAmount}
                            cryptoId={exchangeQuote.receive}
                        />
                    </>
                )}

                {!exchangeQuote.isDex && <TradingExchangeRateInfoItem rateType={rateType} />}

                {bridgeSpeed !== undefined && (
                    <TradingExchangeBridgeSpeedInfoItem
                        isEditable
                        isLoading={isLoading}
                        bridgeSpeed={bridgeSpeed}
                        bridgeSpeedOptions={getTradeBridgeSpeedOptions(exchangeQuote)}
                        sendCryptoId={exchangeQuote.send}
                        receiveCryptoId={exchangeQuote.receive}
                    />
                )}

                {!hasNetworkFeeFailed && (
                    <TradingComposedNetworkFeeInfoItem
                        isLoading={isLoading || isNetworkFeeLoading}
                        account={account}
                        fee={networkFee}
                        edit={networkFeeEdit}
                    />
                )}

                {isMevProtectionFeatureEnabled &&
                    exchangeQuote.isDex &&
                    isMevProtectionSupported &&
                    formStep !== 'SIGN_DATA' && (
                        <TradingExchangeMevProtectionInfoItem
                            isMevProtectionEnabled={isMevProtectionEnabled}
                            supportedNetworks={supportedMevProtectionNetworks}
                        />
                    )}

                <TradingProviderInfoItem exchange={exchange} providers={providers} />

                <InfoItem label={<Translation id="TR_TRADING_EXCHANGE_TYPE" />} direction="row">
                    <Text
                        typographyStyle="body-sm"
                        data-testid="@trading/offer/info/exchange-dex-type"
                    >
                        <Tooltip
                            content={
                                <Translation
                                    id={
                                        exchangeQuote.isDex
                                            ? 'TR_EXCHANGE_DECENTRALIZED_EXCHANGE'
                                            : 'TR_EXCHANGE_CENTRALIZED_EXCHANGE'
                                    }
                                />
                            }
                            hasIcon
                        >
                            <Translation
                                id={exchangeQuote.isDex ? 'TR_EXCHANGE_DEX' : 'TR_EXCHANGE_CEX'}
                            />
                        </Tooltip>
                    </Text>
                </InfoItem>
                <TradingUtilsProviderKyc exchange={exchange} providers={providers} />
            </Column>

            {formStep === 'SIGN_DATA' && (
                <Card>
                    <Text typographyStyle="body-md-strong" as="div" margin={{ bottom: 8 }}>
                        <Translation
                            id="TR_TRADING_EXCHANGE_SIGN_BANNER_TITLE"
                            values={{ provider: providerName }}
                        />
                    </Text>
                    <BannerPoints
                        points={[
                            <Translation
                                id="TR_TRADING_EXCHANGE_SIGN_BANNER_POINT_1"
                                key="TR_TRADING_EXCHANGE_SIGN_BANNER_POINT_1"
                            />,
                            <Translation
                                id="TR_TRADING_EXCHANGE_SIGN_BANNER_POINT_2"
                                key="TR_TRADING_EXCHANGE_SIGN_BANNER_POINT_2"
                            />,
                            <Translation
                                id="TR_TRADING_EXCHANGE_SIGN_BANNER_POINT_3"
                                key="TR_TRADING_EXCHANGE_SIGN_BANNER_POINT_3"
                            />,
                        ]}
                    />
                </Card>
            )}
        </>
    );
};
