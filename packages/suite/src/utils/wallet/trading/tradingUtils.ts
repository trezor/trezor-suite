import { type CoinExtraField, type CryptoId, type ExchangeProviderInfo } from 'invity-api';

import { type HttpReceiverAddress } from '@suite/desktop-app-api';
import { type ExtendedMessageDescriptor } from '@suite/intl';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import {
    type TradingComposedTransactionInfo,
    type TradingType,
    cryptoIdToNetwork,
    getTradingReusableFeePerUnit,
    tradeApi,
} from '@suite-common/trading';
import { type Network, getNetworkType } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { asAmountSubunit, substituteBip43Path, subunitsToUnits } from '@suite-common/wallet-utils';
import TrezorConnect, { type FeeLevel, type TokenInfo } from '@trezor/connect';
import { asCoinSymbol } from '@trezor/connect-common';
import {
    type Output,
    type PrecomposedLevels,
    type PrecomposedLevelsCardano,
} from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import { type AllowanceProvider } from '#src/components/wallet/Allowance/AllowanceProviderInfo';
import {
    type TradingGetAmountLabelsProps,
    type TradingGetAmountLabelsReturnProps,
} from '#src/types/trading/trading';

/**
 * Build a redirect URL for an HTTP-receiver-backed coinmarket flow on desktop.
 * On platforms where the receiver is bypassed for a `trezorsuite://` deeplink
 * (`token === ''`), the token query parameter is omitted.
 */
export const buildHttpReceiverRedirectUrl = (
    address: HttpReceiverAddress | undefined,
    redirectPath: string,
): string => {
    const params = new URLSearchParams({ p: redirectPath });
    if (address?.token) params.set('token', address.token);

    return `${address?.url}?${params.toString()}`;
};

export const translationKeys: Record<
    TradingType,
    Extract<ExtendedMessageDescriptor['id'], 'TR_BUY' | 'TR_TRADING_SELL' | 'TR_TRADING_SWAP'>
> = {
    buy: 'TR_BUY',
    sell: 'TR_TRADING_SELL',
    exchange: 'TR_TRADING_SWAP',
};

export const getComposeAddressPlaceholder = async (
    account: Account,
    network: Network,
    device?: TrezorDevice,
    accounts?: Account[],
    chunkify?: boolean,
) => {
    // the address is later replaced by the address of the sell
    // as a precaution, use user's own address as a placeholder
    const { networkType } = account;
    switch (networkType) {
        case 'bitcoin': {
            // use legacy (the most expensive) address for fee calculation
            // as we do not know what address type the exchange will use
            const availableAccounts = network.accountTypes;
            const bip43Path =
                availableAccounts['legacy']?.bip43Path ??
                availableAccounts['segwit']?.bip43Path ??
                network.bip43Path;

            if (device) {
                // try to get the already discovered legacy account
                const legacyPath = substituteBip43Path(bip43Path);
                const legacyAccount = accounts?.find(a => a.path === legacyPath);
                if (legacyAccount?.addresses?.unused[0]) {
                    return legacyAccount?.addresses?.unused[0].address;
                }
                // if it is not discovered, get an address from trezor
                const result = await TrezorConnect.getAddress({
                    device,
                    coin: asCoinSymbol(account.symbol),
                    path: `${substituteBip43Path(bip43Path)}/0/0`,
                    showOnTrezor: false,
                    chunkify,
                });
                if (result.success) {
                    return result.payload.address;
                }
            }

            // as a fallback, use the change address of current account
            const change = account.addresses?.change;
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const firstChange: NonNullable<typeof change>[number] = change?.[0];

            return firstChange.address;
        }
        case 'ethereum':
            // ethereum address is not used as it breaks calculating fee logic;
            return '';
        case 'cardano':
            // it is not possible to use change address of the current account as the placeholder, some exchanges use Byron addresses
            // which need more fees than Shelley addresses used in the Suite, using dummy Byron address for the placeholder
            // return '37btjrVyb4KDXBNC4haBVPCrro8AQPHwvCMp3RFhhSVWwfFmZ6wwzSK6JK1hY6wHNmtrpTf1kdbva8TCneM2YsiXT7mrzT21EacHnPpz5YyUdj64na';
            return '';
        case 'solana':
        case 'ripple':
        case 'stellar':
            return account.descriptor;
        case 'tron':
            // keep the form address empty; the fee uses composeContext.feeEstimationRecipient
            return '';
        default:
            return exhaustive(networkType);
    }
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
