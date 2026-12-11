import { useState } from 'react';
import { useWatch } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { useTranslation } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import {
    TRADING_FORM_OUTPUT_AMOUNT,
    TRADING_FORM_RECEIVE_CRYPTO_CURRENCY_SELECT,
    TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
    type TradingAssetOption,
    type TradingExchangeType,
    canSwitchExchangeAssets,
    useTradingExchangeBuySupportedCryptoIds,
    useTradingExchangeSellSupportedCryptoIds,
} from '@suite-common/trading';
import { selectEnabledNetworks } from '@suite-common/wallet-core';
import { IconButton, Row } from '@trezor/components';
import { ArrowsDownUpIcon } from '@trezor/icons';

import { useTradingAssetDecimals } from '#src/hooks/wallet/trading/form/common/useTradingAssetDecimals';
import { useTradingFiatRate } from '#src/hooks/wallet/trading/form/common/useTradingFiatRate';
import { useTradingFormContext } from '#src/hooks/wallet/trading/form/useTradingCommonForm';

import { TradingExchangeSwitchInactiveNetworkModal } from './TradingExchangeSwitchInactiveNetworkModal';
import { getPayAmountFromFiatRates, getPayAmountInFormUnit } from '../tradingFormInputsUtils';
import { type HandleAssetsSwitchParams } from '../useTradingExchangeAssetSelect';

type TradingExchangeAssetsSwitchButtonProps = {
    receiveAmount: string | undefined;
    onSwitch: (params: HandleAssetsSwitchParams) => void;
};

export const TradingExchangeAssetsSwitchButton = ({
    receiveAmount,
    onSwitch,
}: TradingExchangeAssetsSwitchButtonProps) => {
    const sellCryptoIds = useTradingExchangeSellSupportedCryptoIds();
    const buyCryptoIds = useTradingExchangeBuySupportedCryptoIds();
    const enabledNetworks = useSelector(selectEnabledNetworks);

    const [inactiveNetworkAsset, setInactiveNetworkAsset] = useState<TradingAssetOption | null>(
        null,
    );

    const { translationString } = useTranslation();
    const { getAssetDecimals } = useTradingAssetDecimals();
    const { control, tradingReceiveAddress, shouldSendInSats } =
        useTradingFormContext<TradingExchangeType>();
    const [sendCryptoSelect, receiveCryptoSelect, sendAmount] = useWatch({
        control,
        name: [
            TRADING_FORM_SEND_CRYPTO_CURRENCY_SELECT,
            TRADING_FORM_RECEIVE_CRYPTO_CURRENCY_SELECT,
            TRADING_FORM_OUTPUT_AMOUNT,
        ],
    });
    const sendRate = useTradingFiatRate({
        symbol: sendCryptoSelect?.networkSymbol,
        tokenAddress: sendCryptoSelect?.contractAddress as TokenAddress | null | undefined,
    });
    const receiveRate = useTradingFiatRate({
        symbol: receiveCryptoSelect?.networkSymbol,
        tokenAddress: receiveCryptoSelect?.contractAddress as TokenAddress | null | undefined,
    });

    const receiveAccountKey = tradingReceiveAddress.selectedAccount?.key;
    const isReceiveNetworkEnabled =
        !!receiveCryptoSelect && enabledNetworks.includes(receiveCryptoSelect.networkSymbol);
    const isAssetPairSwitchable = canSwitchExchangeAssets({
        sendCryptoId: sendCryptoSelect?.id,
        receiveCryptoId: receiveCryptoSelect?.id,
        sellCryptoIds,
        buyCryptoIds,
    });
    const canSwitch = isAssetPairSwitchable && (!isReceiveNetworkEnabled || !!receiveAccountKey);

    const handleClick = () => {
        if (!receiveCryptoSelect) {
            return;
        }

        if (!isReceiveNetworkEnabled) {
            setInactiveNetworkAsset(receiveCryptoSelect);
            onSwitch({});

            return;
        }

        const amount =
            receiveAmount ||
            getPayAmountFromFiatRates({
                amount: sendAmount,
                sendRate,
                receiveRate,
                isAmountInSats: shouldSendInSats,
            });

        onSwitch({
            receiveAccountKey,
            payAmount: amount
                ? getPayAmountInFormUnit({
                      amount,
                      decimals: getAssetDecimals({
                          accountKey: receiveAccountKey,
                          cryptoId: receiveCryptoSelect.id,
                      }),
                      shouldSendInSats,
                  })
                : undefined,
        });
    };

    return (
        <>
            <Row
                height={0}
                position={{ type: 'relative' }}
                zIndex={1}
                justifyContent="center"
                alignItems="center"
            >
                <IconButton
                    icon={ArrowsDownUpIcon}
                    intent="neutral"
                    priority="secondary"
                    size="small"
                    isFloating
                    isDisabled={!canSwitch}
                    onClick={handleClick}
                    data-testid="@trading/form/switch-assets"
                    aria-label={translationString('TR_TRADING_SWITCH_ASSETS')}
                    tooltip={{ isActive: false }}
                />
            </Row>

            {inactiveNetworkAsset && (
                <TradingExchangeSwitchInactiveNetworkModal
                    asset={inactiveNetworkAsset}
                    onClose={() => setInactiveNetworkAsset(null)}
                />
            )}
        </>
    );
};
