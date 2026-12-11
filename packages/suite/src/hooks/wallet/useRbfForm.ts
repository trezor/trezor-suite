import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { type UseFormReturn, useForm } from 'react-hook-form';

import { useBitcoinAmountUnit } from '@suite/amount';
import { selectEffectiveTargetAnonymityByAccountKey } from '@suite/coinjoin';
import { type Network, getNetwork } from '@suite-common/wallet-config';
import {
    DEFAULT_OPRETURN,
    DEFAULT_PAYMENT,
    DEFAULT_VALUES,
    ETH_SPEED_UP_TX_MULTIPLIER,
} from '@suite-common/wallet-constants';
import { DEFAULT_FEE_INFO, selectRawNetworkFeeInfo } from '@suite-common/wallet-core';
import {
    type Account,
    type ChainedTransactions,
    type FeeInfo,
    type FormOptions,
    type FormState,
} from '@suite-common/wallet-types';
import {
    calculateChainedTransactionsFeeForRbf,
    getConvertedOrDefaultFeeInfo,
} from '@suite-common/wallet-utils';
import { type AccountUtxo, type FeeLevel } from '@trezor/connect';
import { isEip1559 } from '@trezor/network-ethereum-suite-common';
import {
    type Output,
    type PrecomposedLevels,
    type PrecomposedLevelsCardano,
    type RbfTransactionParams,
    type RbfTransactionParamsBitcoin,
    type RbfTransactionParamsEthereum,
} from '@trezor/network-module-suite-common-types';
import { BigNumber, throwError } from '@trezor/utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useCoinjoinRegisteredUtxos } from '#src/hooks/wallet/form/useCoinjoinRegisteredUtxos';

import { useCompose } from './form/useCompose';
import { useFees } from './form/useFees';

// Conservative minimum fee rate floor in sat/vB. Bitcoin Core has officially lowered both the min relay tx fee and the incremental relay fee, but actual minimums depend on individual node configurations.
const MIN_FEE_RATE_PER_VB = 0.2;

export type UseRbfProps = {
    account: Account;
    rbfParams: RbfTransactionParams;
    chainedTxs?: ChainedTransactions;
};

type RbfState = {
    account: Account;
    network: Network;
    feeInfo: FeeInfo;
    coinjoinRegisteredUtxos: AccountUtxo[];
    chainedTxs?: ChainedTransactions;
    shouldSendInSats?: boolean;
    formValues: Omit<FormState, 'outputs' | 'selectedUtxos'> & {
        outputs: Array<Omit<Output, 'token'> & { token?: string | null }>;
    };
};

type RbfFormMethods = Pick<
    UseFormReturn<FormState>,
    'control' | 'formState' | 'getValues' | 'register' | 'setValue' | 'trigger'
>;

export type RbfContextValues = RbfState &
    RbfFormMethods & {
        methods: UseFormReturn<FormState>;
        isLoading: boolean;
        showDecreasedOutputs: boolean;
        composedLevels?: PrecomposedLevels | PrecomposedLevelsCardano;
        changeFeeLevel: (level: FeeLevel['label']) => void;
        composeRequest: (field?: string) => Promise<void>;
        signTransaction: () => Promise<boolean | undefined>;
    };

const getBitcoinFeeInfo = (info: FeeInfo, rbfParams: RbfTransactionParamsBitcoin) => {
    const { feeRate } = rbfParams;
    // increase FeeLevels (old rate + defined rate)
    const feeInfo = getConvertedOrDefaultFeeInfo({
        networkType: 'bitcoin',
        feeInfo: info,
    });
    const levels = feeInfo.levels.map(level => ({
        ...level,
        feePerUnit: Math.max(
            new BigNumber(level.feePerUnit).plus(feeRate).toNumber(),
            new BigNumber(feeRate).plus(MIN_FEE_RATE_PER_VB).toNumber(),
        ).toString(),
    }));

    return {
        ...feeInfo,
        levels,
        minFee: Math.max(
            new BigNumber(feeRate).plus(feeInfo.minFee).toNumber(),
            new BigNumber(feeRate).plus(MIN_FEE_RATE_PER_VB).toNumber(),
        ),
    };
};

const getEthereumFeeInfo = (info: FeeInfo, rbfParams: RbfTransactionParamsEthereum): FeeInfo => {
    // use maxFeePerGas as fallback in case backend does not return eip1559 fees
    const currentGasPrice = new BigNumber(rbfParams.gasPrice || rbfParams.maxFeePerGas);
    const feeInfo = getConvertedOrDefaultFeeInfo({
        networkType: 'ethereum',
        feeInfo: info,
    });

    const feeLevel = feeInfo.levels[0];
    if (isEip1559(rbfParams) && isEip1559(feeLevel)) {
        // to bump fee, both maxFeePerGas and maxPriorityFeePerGas have to be higher
        const currentMaxFee = new BigNumber(rbfParams.maxFeePerGas);
        const currentMaxPriorityFee = new BigNumber(rbfParams.maxPriorityFeePerGas);

        const { levels: feeLevelsForEip1559 } = feeInfo;
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const fallbackLevel: (typeof feeLevelsForEip1559)[number] = feeLevelsForEip1559[0];
        const highLevel =
            feeLevelsForEip1559.find(level => level.label === 'high') || fallbackLevel;
        const highMaxFeePerGas = highLevel.maxFeePerGas;
        const highMaxPriorityFeePerGas = highLevel.maxPriorityFeePerGas;
        const newMaxFeePerGas = BigNumber.maximum(currentMaxFee, highMaxFeePerGas ?? 0)
            .multipliedBy(ETH_SPEED_UP_TX_MULTIPLIER)
            .decimalPlaces(9, BigNumber.ROUND_UP)
            .toString();
        const newMaxPriorityFeePerGas = BigNumber.maximum(
            currentMaxPriorityFee,
            highMaxPriorityFeePerGas ?? 0,
        )
            .multipliedBy(ETH_SPEED_UP_TX_MULTIPLIER)
            .decimalPlaces(9, BigNumber.ROUND_UP)
            .toString();

        return {
            ...feeInfo,
            levels: [
                {
                    ...highLevel,
                    label: 'normal' as const,
                    maxFeePerGas: newMaxFeePerGas,
                    maxPriorityFeePerGas: newMaxPriorityFeePerGas,
                },
            ],
        };
    }

    const { levels: feeLevels } = feeInfo;
    // @ts-expect-error: indexing with noUncheckedIndexedAccess
    const firstLevel: (typeof feeLevels)[number] = feeLevels[0];
    const minFeeFromNetwork = new BigNumber(firstLevel.feePerUnit);
    const fee = BigNumber.maximum(minFeeFromNetwork, currentGasPrice.plus(feeInfo.minFee));

    // increase FeeLevel only if it's lower than predefined
    const levels = feeInfo.levels.map(level => ({
        ...level,
        feePerUnit: fee.toString(),
    }));

    return {
        ...feeInfo,
        levels,
        minFee: currentGasPrice.plus(feeInfo.minFee).toNumber(), // increase required minFee rate
    };
};

const getRbfFeeInfo = (info: FeeInfo, rbfParams: RbfTransactionParams) => {
    if (rbfParams.type === 'bitcoin') return getBitcoinFeeInfo(info, rbfParams);
    if (rbfParams.type === 'ethereum') return getEthereumFeeInfo(info, rbfParams);

    return info;
};

const useRbfState = ({ account, rbfParams, chainedTxs }: UseRbfProps): RbfState => {
    const networkFees = useSelector(state => selectRawNetworkFeeInfo(state, account.symbol));
    const targetAnonymity = useSelector(state =>
        selectEffectiveTargetAnonymityByAccountKey(state, account.key),
    );
    const coinjoinRegisteredUtxos = useCoinjoinRegisteredUtxos({ account });

    const { shouldSendInSats } = useBitcoinAmountUnit(account.symbol);
    const network = getNetwork(account.symbol);

    return useMemo(() => {
        const rbfFeeInfo = networkFees ? getRbfFeeInfo(networkFees, rbfParams) : DEFAULT_FEE_INFO;
        // filter out utxos generated by this transaction
        const otherUtxo = (account.utxo || []).filter(input => input.txid !== rbfParams.txid);
        // filter out utxos with anonymity level below target and currently registered
        const availableUtxo =
            account.accountType === 'coinjoin'
                ? otherUtxo.filter(
                      utxo =>
                          (account.addresses?.anonymitySet?.[utxo.address] || 1) >=
                              (targetAnonymity || 1) && !coinjoinRegisteredUtxos.includes(utxo),
                  )
                : otherUtxo;

        // A cancel transaction sends everything back to a change address. Keeping that output
        // is the only way to bump it, otherwise nothing is left to compose.
        const isCancelTransaction = rbfParams.outputs.every(o => o.type === 'change');

        // override Account data
        const rbfAccount = {
            ...account,
            // on EVM, when send tx is pending, balance has not been changed yet
            availableBalance:
                account.networkType === 'ethereum' ? account.balance : account.availableBalance,
            // a cancel transaction sends its whole output back, which would sweep in every other utxo
            utxo:
                rbfParams.type === 'bitcoin'
                    ? rbfParams.utxo.concat(isCancelTransaction ? [] : availableUtxo)
                    : undefined,
        };

        // transform original outputs
        const outputs = rbfParams.outputs.flatMap(o => {
            if (o.type === 'change' && !isCancelTransaction) return [];
            if (o.type === 'opreturn') {
                return {
                    ...DEFAULT_OPRETURN,
                    dataHex: o.dataHex,
                    dataAscii: o.dataAscii,
                };
            }

            return {
                ...DEFAULT_PAYMENT,
                address: o.address,
                amount: shouldSendInSats ? o.amount : o.formattedAmount,
                token: o.token,
            };
        });

        // if there is no change output in the transaction **and** there is no other utxos to add try to decrease amount immediately
        // otherwise use decrease amount only as a fallback (see useEffect below)
        // a cancel transaction always pays the fee from its only output
        const setMaxOutputId =
            account.networkType === 'bitcoin' &&
            (isCancelTransaction ||
                (!rbfParams.outputs.some(o => o.type === 'change') && availableUtxo.length < 1))
                ? outputs.findIndex(o => o.type === 'payment')
                : undefined;

        // Set baseFee only if chainedTxs are present.
        const baseFee = chainedTxs && calculateChainedTransactionsFeeForRbf({ chainedTxs });

        return {
            account: rbfAccount,
            network,
            feeInfo: rbfFeeInfo,
            coinjoinRegisteredUtxos,
            chainedTxs,
            shouldSendInSats,
            formValues: {
                ...DEFAULT_VALUES,
                txType: 'send',
                outputs,
                selectedFee: undefined,
                setMaxOutputId,
                options: ['broadcast'] satisfies FormOptions[],
                transactionData:
                    rbfParams.type === 'ethereum' ? rbfParams.transactionData : undefined,
                rbfParams,
                baseFee,
            },
        };
    }, [
        account,
        coinjoinRegisteredUtxos,
        chainedTxs,
        networkFees,
        network,
        rbfParams,
        shouldSendInSats,
        targetAnonymity,
    ]);
};

export const useRbf = (props: UseRbfProps): RbfContextValues => {
    // local state
    const state = useRbfState(props);
    const { formValues, feeInfo, account } = state;

    const [isReduceChangePossible, setIsReduceChangePossible] = useState(false);
    const [showDecreasedOutputs, setShowDecreasedOutputs] = useState(false);

    // react-hook-form
    const useFormMethods = useForm<FormState>({ mode: 'onChange', defaultValues: formValues });
    const { register, control, setValue, getValues, formState, trigger } = useFormMethods;

    // react-hook-form auto register custom form fields (without HTMLElement)
    useEffect(() => {
        register('outputs');
        register('setMaxOutputId');
        register('options');
    }, [register]);

    // sub-hook
    const { isLoading, composeRequest, composedLevels, onFeeLevelChange, signTransaction } =
        useCompose({
            ...useFormMethods,
            formState,
            state,
            defaultField: 'selectedFee',
        });

    // sub-hook
    const { changeFeeLevel } = useFees({
        defaultValue: formValues.selectedFee,
        feeInfo,
        onChange: onFeeLevelChange,
        composeRequest,
        composedLevels,
        ...useFormMethods,
        formState,
    });

    // If automatically composed transaction throws NOT-ENOUGH-FUNDS error
    useEffect(() => {
        if (account.networkType !== 'bitcoin' || !composedLevels) return;
        const { selectedFee, setMaxOutputId, outputs } = getValues();
        const tx = composedLevels[selectedFee || 'normal'];
        // sometimes tx is undefined (e.g. when fee level is changed during the initial compose)
        if (!tx) return;

        const isSetMaxUsed = typeof setMaxOutputId === 'number';
        if (tx.type === 'final') {
            if (!isSetMaxUsed) {
                // reducing change is possible. do not use DecreasedOutputs ever in that case
                setIsReduceChangePossible(true);
            } else {
                // show DecreasedOutputs view
                setShowDecreasedOutputs(true);
            }
        }

        if (!isReduceChangePossible && tx.type === 'error' && tx.error === 'NOT-ENOUGH-FUNDS') {
            // try again with decreased output (use set-max calculation on the first possible output)
            if (!isSetMaxUsed) {
                setValue(
                    'setMaxOutputId',
                    outputs.findIndex(o => o.type === 'payment'),
                );
                composeRequest();
            }
            // set-max was already used and still no effect?
            // do not try to compose again and show error
        }
    }, [
        account.networkType,
        composedLevels,
        composeRequest,
        getValues,
        setValue,
        isReduceChangePossible,
    ]);

    return {
        ...state,
        methods: useFormMethods,
        isLoading,
        showDecreasedOutputs,
        register,
        control,
        formState,
        setValue,
        getValues,
        composedLevels,
        changeFeeLevel,
        composeRequest,
        signTransaction,
        trigger,
    };
};

export const RbfContext = createContext<RbfContextValues | null>(null);
RbfContext.displayName = 'RbfContext';

// Used across rbf form components
// Provide combined context of `react-hook-form` with custom values as RbfContextValues
export const useRbfContext = () =>
    useContext(RbfContext) ?? throwError('useRbfContext used without Context');
