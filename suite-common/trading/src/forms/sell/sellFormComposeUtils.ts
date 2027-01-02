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
import { type GeneralPrecomposedLevels } from '@trezor/network-module-suite-common-types';

import { type TradingComposedTransactionInfo } from '../../reducers/tradingCommonReducer';

// TODO: share with the exchange form when it is rebuilt on a slice.
type SellFormComposed = {
    selectedFee: FeeLevelLabel;
    transaction: NonNullable<TradingComposedTransactionInfo['composed']>;
};

// TODO: share with the exchange form when it is rebuilt on a slice.
type SellFormComposeError =
    { type: 'compose-failed' } | { type: 'compose'; key: string; values?: Record<string, string> };

type SellFormComposeResult = {
    composed: SellFormComposed | undefined;
    error: SellFormComposeError | undefined;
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
};

// TODO: share with the exchange form when it is rebuilt on a slice.
export const getSellFormComposeFormState = ({
    amount,
    contractAddress,
    feeEstimate,
}: GetSellFormComposeFormStateParams): FormState => ({
    ...DEFAULT_VALUES,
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

// TODO: share with the exchange form when it is rebuilt on a slice.
export const getSellFormComposeResult = (
    levels: GeneralPrecomposedLevels | undefined,
): SellFormComposeResult => {
    if (!levels) {
        return { composed: undefined, error: { type: 'compose-failed' } };
    }

    const selectedFee = getSellFormFeeLevel(levels);
    const composed = levels[selectedFee];

    if (!composed || composed.type === 'error') {
        const errorMessage = composed?.errorMessage;

        return {
            composed: undefined,
            error: errorMessage
                ? { type: 'compose', key: errorMessage.id, values: errorMessage.values }
                : undefined,
        };
    }

    return {
        composed: { selectedFee, transaction: composed },
        error: undefined,
    };
};
