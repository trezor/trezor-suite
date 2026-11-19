import { CommonActions } from '@react-navigation/native';

import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import {
    type AccountKey,
    type FormOptions,
    type FormState,
    type GeneralPrecomposedLevels,
    type GeneralPrecomposedTransaction,
    isFinalPrecomposedTransaction,
} from '@suite-common/wallet-types';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import {
    AccountDetailStackRoutes,
    AppTabsRoutes,
    AssetsStackRoutes,
    RootStackRoutes,
    TransactionDetailStackRoutes,
} from '@suite-native/navigation';
import { type Utxo } from '@trezor/blockchain-link-types';
import { type FeeLevel } from '@trezor/connect';
import { BigNumber } from '@trezor/utils';

import { type SendOutputFieldName, type SendOutputsFormValues } from './sendOutputsFormSchema';

export const getOutputFieldName = <TField extends SendOutputFieldName>(
    index: number,
    field: TField,
): `outputs.${number}.${TField}` => `outputs.${index}.${field}`;

type GetSendFeeStatusParams = {
    feeLevel: GeneralPrecomposedTransaction | undefined;
    symbol: NetworkSymbol;
    availableBalance: string;
    networkReserve?: string;
    amount: string;
};

type SendFeeStatus = {
    isFeeReady: boolean;
    maxAmountForReserve?: string;
};

export const getSendFeeStatus = ({
    feeLevel,
    symbol,
    availableBalance,
    networkReserve,
    amount,
}: GetSendFeeStatusParams): SendFeeStatus => {
    if (!isFinalPrecomposedTransaction(feeLevel)) return { isFeeReady: false };
    if (!networkReserve) return { isFeeReady: true };

    const maxAmountForReserve = new BigNumber(formatNetworkAmount(availableBalance, symbol))
        .minus(networkReserve)
        .minus(formatNetworkAmount(feeLevel.fee, symbol))
        .toFixed();

    return {
        isFeeReady: new BigNumber(feeLevel.max ?? amount).lte(maxAmountForReserve),
        maxAmountForReserve,
    };
};

export type AmountComposeError =
    | { id: 'AMOUNT_IS_LESS_THAN_RESERVE'; reserve?: string }
    | { id: 'TR_STELLAR_RECIPIENT_MISSING_TRUSTLINE'; symbol: string };

export const getAmountComposeError = (
    feeLevels: GeneralPrecomposedLevels,
): AmountComposeError | undefined => {
    // Object.values of a union of records falls back to any[].
    const levels: GeneralPrecomposedTransaction[] = Object.values(feeLevels);

    for (const level of levels) {
        if (level.type !== 'error') continue;

        if (level.error === 'TR_STELLAR_RECIPIENT_MISSING_TRUSTLINE') {
            return {
                id: 'TR_STELLAR_RECIPIENT_MISSING_TRUSTLINE',
                symbol: level.errorMessage?.values?.symbol ?? '',
            };
        }

        if (level.error === 'AMOUNT_IS_LESS_THAN_RESERVE') {
            return {
                id: 'AMOUNT_IS_LESS_THAN_RESERVE',
                reserve: level.errorMessage?.values?.reserve,
            };
        }
    }

    return undefined;
};

type GetSendMaxAmountParams = {
    isTokenFlow: boolean;
    tokenBalance?: string;
    normalFeeLevelMaxAmount?: string;
};

export const getSendMaxAmount = ({
    isTokenFlow,
    tokenBalance,
    normalFeeLevelMaxAmount,
}: GetSendMaxAmountParams): string | undefined =>
    isTokenFlow ? tokenBalance : normalFeeLevelMaxAmount;

const buildDraftOptions = ({
    destinationTag,
    transactionData,
}: Pick<SendOutputsFormValues, 'destinationTag' | 'transactionData'>): FormOptions[] => [
    'broadcast',
    ...(destinationTag ? (['destinationTag'] as const) : []),
    ...(transactionData ? (['transactionData'] as const) : []),
];

export const constructFormDraft = ({
    formValues: { outputs, transactionData, ...restFormValues },
    tokenContract,
    feeLevel = { label: 'normal', feePerUnit: '' },
    selectedUtxos = [],
}: {
    formValues: SendOutputsFormValues;
    tokenContract?: TokenAddress;
    feeLevel?: Pick<FeeLevel, 'label' | 'feePerUnit' | 'feeLimit'>;
    selectedUtxos?: Utxo[];
}): FormState => ({
    txType: 'send',
    outputs: outputs.map(({ address, resolvedAddress, amount, label, fiat = '' }) => ({
        address,
        // An empty string is the form's "name did not resolve" marker, never an address.
        resolvedAddress: resolvedAddress || undefined,
        amount,
        label,
        type: 'payment',
        token: tokenContract ?? null,
        fiat,
        currency: { label: '', value: '' },
    })),
    isCoinControlEnabled: selectedUtxos.length > 0,
    hasCoinControlBeenOpened: false,
    selectedUtxos,
    options: buildDraftOptions({ destinationTag: restFormValues.destinationTag, transactionData }),
    selectedFee: feeLevel.label,
    feePerUnit: feeLevel.feePerUnit,
    feeLimit: feeLevel.feeLimit ?? '',
    transactionData: transactionData || undefined,
    ...restFormValues,
});

export const isSameUtxo = (utxo1: Utxo, utxo2: Utxo): boolean =>
    utxo1.txid === utxo2.txid && utxo1.vout === utxo2.vout;

export type SendFlowExitDestination =
    { type: 'assetDetail'; networkSymbol: NetworkSymbol } | { type: 'accountDetail' };

type GetSendFlowExitDestinationParams = {
    isAssetsFirstEnabled: boolean;
    networkSymbol: NetworkSymbol | null | undefined;
};

/**
 * The assets-first experiment exits the send flow to the asset detail, every other case exits to
 * the account detail. Without a resolved network symbol there is no asset detail to open.
 */
export const getSendFlowExitDestination = ({
    isAssetsFirstEnabled,
    networkSymbol,
}: GetSendFlowExitDestinationParams): SendFlowExitDestination =>
    isAssetsFirstEnabled && networkSymbol
        ? { type: 'assetDetail', networkSymbol }
        : { type: 'accountDetail' };

type NavigateOutOfSendFlowActionParams = {
    accountKey: AccountKey;
    destination: SendFlowExitDestination;
    tokenContract?: TokenAddress;
    txid?: string;
};

export const navigateOutOfSendFlowAction = ({
    accountKey,
    destination,
    tokenContract,
    txid,
}: NavigateOutOfSendFlowActionParams) => {
    const detailRoute =
        destination.type === 'assetDetail'
            ? {
                  name: RootStackRoutes.AssetsStack,
                  params: {
                      screen: AssetsStackRoutes.AssetDetail,
                      params: {
                          networkSymbol: destination.networkSymbol,
                          tokenContract,
                      },
                  },
              }
            : {
                  name: RootStackRoutes.AccountDetailStack,
                  params: {
                      screen: AccountDetailStackRoutes.AccountDetail,
                      params: {
                          accountKey,
                          tokenContract,
                          closeActionType: 'back',
                      },
                  },
              };

    const routes: any[] = [
        {
            name: RootStackRoutes.AppTabs,
            params: {
                screen: AppTabsRoutes.HomeStack,
            },
        },
        detailRoute,
    ];

    if (txid) {
        routes.push({
            name: RootStackRoutes.TransactionDetailStack,
            params: {
                screen: TransactionDetailStackRoutes.TransactionDetail,
                params: {
                    accountKey,
                    tokenContract,
                    txid,
                    closeActionType: 'close',
                    source: 'send',
                },
            },
        });
    }

    // Reset navigation stack to the transaction detail screen with HomeStack as a previous step, so the user can navigate back there.
    return CommonActions.reset({
        index: 1,
        routes,
    });
};
