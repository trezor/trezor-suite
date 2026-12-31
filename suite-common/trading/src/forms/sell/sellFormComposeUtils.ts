import { getNetwork } from '@suite-common/wallet-config';
import { DEFAULT_PAYMENT, DEFAULT_VALUES } from '@suite-common/wallet-constants';
import {
    type Account,
    type AccountKey,
    type ComposeActionContext,
    type FeeInfo,
    type FeeLevelLabel,
    type FormState,
} from '@suite-common/wallet-types';
import { asAmountSubunit, subunitsToUnits } from '@suite-common/wallet-utils';
import { type GeneralPrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { BigNumber } from '@trezor/utils';

import { type TradingComposedTransactionInfo } from '../../reducers/tradingCommonReducer';
import {
    type TradingAmountError,
    validateTradingAmountNetworkReserve,
} from '../../validation/tradingAmountValidation';

// TODO: share with the exchange form when it is rebuilt on a slice.
export type SellFormComposed = {
    selectedFee: FeeLevelLabel;
    transaction: NonNullable<TradingComposedTransactionInfo['composed']>;
};

type SellFormComposeResult = {
    composed: SellFormComposed | undefined;
    maxAmount: string | undefined;
    error: TradingAmountError | undefined;
    hasFailed: boolean;
};

// TODO: share with the exchange form when it is rebuilt on a slice.
export type SellFormFeeEstimate = {
    accountKey: AccountKey;
    address: string;
    recipient: string | undefined;
};

const DEFAULT_FEE_LEVEL: FeeLevelLabel = 'normal';

type GetSellFormComposeFormStateParams = {
    amount: string;
    contractAddress: string | undefined;
    feeEstimate: SellFormFeeEstimate;
    isMax: boolean;
};

// TODO: share with the exchange form when it is rebuilt on a slice.
export const getSellFormComposeFormState = ({
    amount,
    contractAddress,
    feeEstimate,
    isMax,
}: GetSellFormComposeFormStateParams): FormState => ({
    ...DEFAULT_VALUES,
    setMaxOutputId: isMax ? 0 : undefined,
    selectedUtxos: [],
    options: ['broadcast'],
    outputs: [
        {
            ...DEFAULT_PAYMENT,
            address: feeEstimate.address,
            amount,
            token: contractAddress ?? null,
        },
    ],
});

type GetSellFormComposeContextParams = {
    account: Account;
    feeInfo: FeeInfo;
    feeEstimate: SellFormFeeEstimate;
};

// TODO: share with the exchange form when it is rebuilt on a slice.
export const getSellFormComposeContext = ({
    account,
    feeInfo,
    feeEstimate,
}: GetSellFormComposeContextParams): ComposeActionContext => ({
    account,
    network: getNetwork(account.symbol),
    feeInfo,
    feeEstimationRecipient: feeEstimate.recipient,
    assumeNewAccount: true,
});

const isPassingLevel = (levels: GeneralPrecomposedLevels, label: string) => {
    const level = levels[label];

    return !!level && level.type !== 'error';
};

const getSellFormFeeLevel = (levels: GeneralPrecomposedLevels): FeeLevelLabel => {
    if (isPassingLevel(levels, DEFAULT_FEE_LEVEL)) {
        return DEFAULT_FEE_LEVEL;
    }

    const cheapestPassingLevel = Object.keys(levels)
        .reverse()
        .find((label): label is FeeLevelLabel => isPassingLevel(levels, label));

    return cheapestPassingLevel ?? DEFAULT_FEE_LEVEL;
};

type SellFormComposeResultInputs = {
    account: Account;
    amount: string;
    contractAddress: string | undefined;
    isNetworkReserveEnabled: boolean;
    isMax: boolean;
};

// TODO: share with the exchange form when it is rebuilt on a slice.
export const getSellFormComposeResult = (
    levels: GeneralPrecomposedLevels | undefined,
    {
        account,
        amount,
        contractAddress,
        isNetworkReserveEnabled,
        isMax,
    }: SellFormComposeResultInputs,
): SellFormComposeResult => {
    const selectedFee = levels ? getSellFormFeeLevel(levels) : DEFAULT_FEE_LEVEL;
    const level = levels?.[selectedFee];
    const passingLevel = level && level.type !== 'error' ? level : undefined;
    const composed: SellFormComposed | undefined = passingLevel && {
        selectedFee,
        transaction: passingLevel,
    };
    const errorMessage = level?.type === 'error' ? level.errorMessage : undefined;
    const maxAmount = isMax ? passingLevel?.max : undefined;
    const reserveError = validateTradingAmountNetworkReserve(isMax ? (maxAmount ?? '') : amount, {
        account,
        contractAddress,
        isNetworkReserveEnabled,
        fee:
            composed &&
            subunitsToUnits({
                value: asAmountSubunit(new BigNumber(composed.transaction.fee)),
                symbol: account.symbol,
            }).toString(),
    });

    return {
        composed,
        maxAmount,
        error:
            reserveError ??
            (errorMessage && {
                type: 'compose',
                key: errorMessage.id,
                values: errorMessage.values,
            }),
        hasFailed: !levels,
    };
};
