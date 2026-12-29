import { type CoinExtraField, type CryptoId, type ExchangeProviderInfo } from 'invity-api';

import { type ExtendedMessageDescriptor } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type TradingComposedTransactionInfo,
    type TradingType,
    cryptoIdToNetwork,
    getTradingReusableFeePerUnit,
    tradeApi,
} from '@suite-common/trading';
import { getNetworkType } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { asAmountSubunit, subunitsToUnits } from '@suite-common/wallet-utils';
import { type FeeLevel, type TokenInfo } from '@trezor/connect';
import {
    type Output,
    type PrecomposedLevels,
    type PrecomposedLevelsCardano,
} from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { type AllowanceProvider } from '#src/components/wallet/Allowance/AllowanceProviderInfo';
import {
    type TradingGetAmountLabelsProps,
    type TradingGetAmountLabelsReturnProps,
} from '#src/types/trading/trading';

export const translationKeys: Record<
    TradingType,
    Extract<ExtendedMessageDescriptor['id'], 'TR_BUY' | 'TR_TRADING_SELL' | 'TR_TRADING_SWAP'>
> = {
    buy: 'TR_BUY',
    sell: 'TR_TRADING_SELL',
    exchange: 'TR_TRADING_SWAP',
};

export const tradingGetAmountLabels = ({
    type,
    amountInCrypto,
}: TradingGetAmountLabelsProps): TradingGetAmountLabelsReturnProps => {
    const youGet = 'TR_TRADING_YOU_GET';
    const youPay = 'TR_TRADING_YOU_PAY';
    const youWillGet = 'TR_TRADING_YOU_WILL_GET';
    const youWillPay = 'TR_TRADING_YOU_WILL_PAY';
    const exchangeAmount = 'TR_TRADING_SWAP_AMOUNT';

    if (type === 'exchange') {
        return {
            inputLabel: exchangeAmount,
            offerLabel: youGet,
            labelComparatorOffer: youWillGet,
            sendLabel: youPay,
            receiveLabel: youGet,
        };
    }

    if (type === 'sell') {
        return {
            inputLabel: amountInCrypto ? youPay : youGet,
            offerLabel: amountInCrypto ? youGet : youPay,
            labelComparatorOffer: amountInCrypto ? youWillGet : youWillPay,
            sendLabel: youGet,
            receiveLabel: youPay,
        };
    }

    return {
        inputLabel: amountInCrypto ? youGet : youPay,
        offerLabel: amountInCrypto ? youPay : youGet,
        labelComparatorOffer: amountInCrypto ? youWillPay : youWillGet,
        sendLabel: youPay,
        receiveLabel: youGet,
    };
};

/**
 * Rounding up to two decimal places
 */
export const tradingGetRoundedFiatAmount = (amount: string | undefined): string => {
    if (!amount) return '';

    const numberAmount = new BigNumber(amount);

    if (!numberAmount.isNaN()) return numberAmount.toFixed(2, BigNumber.ROUND_HALF_UP);

    return '';
};

export const tradingGetAccountLabel = (label: string, shouldSendInSats: boolean | undefined) =>
    label === 'BTC' && shouldSendInSats ? 'sat' : label;

interface ResolveAddressAndTokenProps {
    address: string;
    token: string | null;
}

export const resolveAddressAndToken = <A extends Pick<Account, 'symbol' | 'descriptor'>>(
    account: A | undefined | null,
    tokenContractAddress: TokenInfo['contract'] | undefined | null,
): ResolveAddressAndTokenProps => {
    if (!account) {
        return { address: '', token: null };
    }
    const networkType = getNetworkType(account.symbol);

    // set token address for ERC20 transaction to estimate the fees more precisely
    if (networkType === 'ethereum') {
        return {
            address: tokenContractAddress ?? '',
            token: tokenContractAddress ?? null,
        };
    }

    if (networkType === 'solana' && !tokenContractAddress) {
        return { address: account.descriptor, token: null };
    }

    return { address: '', token: tokenContractAddress ?? null };
};

interface GetFeeInUnitsProps {
    symbol: NetworkSymbol;
    composedLevels?: PrecomposedLevels | PrecomposedLevelsCardano;
    selectedFee?: FeeLevel['label'];
}

export const getFeeInUnits = ({
    symbol,
    composedLevels,
    selectedFee = 'normal',
}: GetFeeInUnitsProps): string => {
    const selectedFeeLevel = composedLevels?.[selectedFee];
    if (!selectedFeeLevel) return '0';

    if (selectedFeeLevel.type !== 'final' && selectedFeeLevel.type !== 'nonfinal') {
        return '0';
    }

    const { fee } = selectedFeeLevel;

    const feeInUnits = subunitsToUnits({
        value: asAmountSubunit(new BigNumber(fee)),
        symbol,
    }).toString();

    return feeInUnits;
};

export const getTradingFirstOutput = (outputs: Output[] | undefined) => {
    const firstOutput = outputs?.[0];
    const amount = firstOutput?.amount ?? '';
    const token = firstOutput?.token ?? null;
    const tokenAddress = token as TokenAddress | null;

    return { amount, token, tokenAddress };
};

export const getBuyReceiveExtraFieldDescription = (
    cryptoId: CryptoId | undefined,
    name: string,
): CoinExtraField | undefined => {
    const networkType = cryptoIdToNetwork(cryptoId)?.networkType;

    if (networkType === 'ripple') {
        return { name, description: name, required: false, type: 'number' };
    }

    if (networkType === 'stellar') {
        return { name, description: name, required: false, type: 'text' };
    }

    return undefined;
};

type TradingAllowanceProviderInfo = Pick<ExchangeProviderInfo, 'name' | 'companyName' | 'logo'>;

export const getTradingAllowanceProvider = ({
    name,
    companyName,
    logo,
}: TradingAllowanceProviderInfo): AllowanceProvider => ({
    name,
    companyName,
    logo: logo ? tradeApi.getProviderLogoUrl(logo) : undefined,
    label: 'TR_TRADING_PROVIDER',
});

export const getRedirectFeeHash = (
    networkType: Account['networkType'],
    { composed, selectedFee }: TradingComposedTransactionInfo,
) => {
    if (!composed) {
        return '';
    }

    const isNormalFee =
        networkType === 'solana' || (networkType === 'tron' && selectedFee !== 'custom');
    const feeLimit = composed.feeLimit ? `/${composed.feeLimit}` : '';

    return `/${isNormalFee ? 'normal' : 'custom'}/${getTradingReusableFeePerUnit(networkType, composed)}/${composed.maxFeePerGas}/${composed.maxPriorityFeePerGas}${feeLimit}`;
};
