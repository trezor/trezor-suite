import { type ReactNode } from 'react';

import { type CryptoId } from 'invity-api';

import { Address } from '@suite/address';
import { BaseCurrencyValue } from '@suite/amount';
import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { getFiatCurrencyFlag } from '@suite-common/flags';
import { useFormatters } from '@suite-common/formatters';
import { type TokenAddress } from '@suite-common/tokens';
import { toTokenCryptoId, useTradingCoinSymbol } from '@suite-common/trading';
import { getCoingeckoId, getNetwork } from '@suite-common/wallet-config';
import {
    type FormStateTradingCryptoCurrency,
    type FormStateTradingFiatCurrency,
    asBaseCurrencyAmount,
} from '@suite-common/wallet-types';
import { Card, Column, Divider, Flag, H4, InfoItem, Row, Text } from '@trezor/components';
import { TokenIcon, selectShouldShowNetworkIcon } from '@trezor/product-components';
import { BigNumber, localizeNumber } from '@trezor/utils';

import { TransactionReviewOutputStatus } from '#src/components/suite/modals/ReduxModal/TransactionReviewModal/TransactionReviewOutputList/TransactionReviewOutputStatus';
import { useSelector } from '#src/hooks/suite/useSelector';

export type TransactionReviewOutputAssetsProps = {
    title: ReactNode;
    state: 'active' | 'confirmed' | 'unconfirmed';
    send: FormStateTradingCryptoCurrency;
    receive?: FormStateTradingCryptoCurrency | FormStateTradingFiatCurrency;
    receiveAddress?: string;
};

type TransactionReviewOutputAssetsCryptoCurrencyProps = {
    type: 'send' | 'receive';
    isSwap: boolean;
    cryptoCurrency: FormStateTradingCryptoCurrency;
};

type TransactionReviewOutputAssetsToProps = {
    receive: FormStateTradingCryptoCurrency | FormStateTradingFiatCurrency;
};

const TransactionReviewOutputAssetsCryptoCurrency = ({
    isSwap,
    cryptoCurrency,
    type,
}: TransactionReviewOutputAssetsCryptoCurrencyProps) => {
    const { symbol, contractAddress, amount } = cryptoCurrency;
    const network = getNetwork(symbol);
    const isTokenAmount = !!cryptoCurrency.contractAddress;
    const formattedAmount = localizeNumber(amount, 'en-US');

    const showNetworkIcon = useSelector(state =>
        selectShouldShowNetworkIcon(state, symbol, contractAddress),
    );

    const cryptoId = contractAddress
        ? toTokenCryptoId(symbol, contractAddress)
        : (getCoingeckoId(symbol) as CryptoId);
    const tokenSymbol = useTradingCoinSymbol(contractAddress ? cryptoId : undefined);
    const displaySymbol = contractAddress ? tokenSymbol : network.displaySymbol;

    const renderAssetLogo = () => {
        if (contractAddress) {
            return (
                <TokenIcon
                    size={24}
                    networkSymbol={symbol}
                    contractAddress={contractAddress}
                    placeholder={displaySymbol ?? ''}
                    showNetworkIcon={showNetworkIcon}
                />
            );
        }

        return <TokenIcon size={24} networkSymbol={symbol} showNetworkIcon />;
    };

    return (
        <InfoItem
            label={
                <Row alignItems="center" gap={12} margin={{ left: 32 }}>
                    {renderAssetLogo()}
                    <Text
                        intent={type === 'receive' ? 'brand' : 'critical'}
                        data-testid={`@modal/assets/${type}/crypto`}
                    >
                        {type === 'receive' ? ' + ' : ' - '}
                        {isSwap ? (
                            <HiddenPlaceholder value={formattedAmount} />
                        ) : (
                            formattedAmount
                        )}{' '}
                        {displaySymbol}
                    </Text>
                </Row>
            }
            direction="row"
            verticalAlignment="center"
            data-testid={`@modal/assets/${type}`}
        >
            <Text
                intent="neutral"
                priority="secondary"
                typographyStyle="body-sm"
                data-testid={`@modal/assets/${type}/fiat`}
            >
                &asymp;{' '}
                <BaseCurrencyValue
                    amount={amount}
                    symbol={symbol}
                    tokenAddress={isTokenAmount ? (contractAddress as TokenAddress) : undefined}
                    disableHiddenPlaceholder={!isSwap}
                />
            </Text>
        </InfoItem>
    );
};

const TransactionReviewOutputAssetsTo = ({ receive }: TransactionReviewOutputAssetsToProps) => {
    const { BaseCurrencyAmountFormatter } = useFormatters();

    if ('fiatCurrency' in receive) {
        const fiatCurrencyFlag = getFiatCurrencyFlag(receive.fiatCurrency);
        const formattedAmount = BaseCurrencyAmountFormatter.format(
            asBaseCurrencyAmount(new BigNumber(receive.amount)),
            { currency: receive.fiatCurrency, style: 'decimal' },
        );

        return (
            <InfoItem
                label={
                    <Row alignItems="center" gap={12} margin={{ left: 32 }}>
                        {!!fiatCurrencyFlag && <Flag country={fiatCurrencyFlag} size={24} />}
                        <Text intent="brand" data-testid="@modal/assets/receive/label">
                            + {formattedAmount} {receive.fiatCurrency}
                        </Text>
                    </Row>
                }
                data-testid="@modal/assets/receive"
                direction="row"
                verticalAlignment="start"
            />
        );
    }

    return (
        <TransactionReviewOutputAssetsCryptoCurrency
            cryptoCurrency={receive}
            type="receive"
            isSwap
        />
    );
};

export const TransactionReviewOutputAssets = ({
    title,
    send,
    receive,
    receiveAddress,
    state,
}: TransactionReviewOutputAssetsProps) => (
    <>
        <Card
            paddingType="none"
            type={state === 'confirmed' ? 'contrast' : 'raised'}
            header={
                <Row gap={12} padding={12}>
                    <TransactionReviewOutputStatus state={state} />
                    <H4
                        margin={{ left: 4 }}
                        typographyStyle={state !== 'unconfirmed' ? 'body-sm-strong' : 'body-sm'}
                    >
                        {title}
                    </H4>
                </Row>
            }
        >
            <Column>
                <Column padding={12}>
                    <TransactionReviewOutputAssetsCryptoCurrency
                        cryptoCurrency={send}
                        isSwap={!receive || !('fiatCurrency' in receive)}
                        type="send"
                    />
                </Column>
                {receive && (
                    <>
                        <Divider margin={{}} />
                        <Column padding={12}>
                            <TransactionReviewOutputAssetsTo receive={receive} />
                        </Column>
                    </>
                )}
                {receiveAddress && (
                    <>
                        <Divider margin={{}} />
                        <Column padding={12}>
                            <InfoItem
                                label={
                                    <Text intent="neutral" padding={{ left: 32 }}>
                                        <Translation id="TR_RECIPIENT" />
                                    </Text>
                                }
                                direction="row"
                                verticalAlignment="start"
                            >
                                <Address
                                    typographyStyle="body-sm"
                                    value={receiveAddress}
                                    isChunked={false}
                                    isDeviceRendered
                                    data-testid="@modal/assets/receive/address"
                                />
                            </InfoItem>
                        </Column>
                    </>
                )}
            </Column>
        </Card>
    </>
);
