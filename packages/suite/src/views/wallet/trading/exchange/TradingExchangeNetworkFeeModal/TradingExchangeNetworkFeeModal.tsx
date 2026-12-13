import { useEffect, useEffectEvent, useLayoutEffect, useMemo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';

import { useFeesContextValue } from '@suite/fees';
import {
    TRADING_FEE_LEVEL_PRIORITY,
    type TradingComposedTransactionInfo,
} from '@suite-common/trading';
import { getNetwork } from '@suite-common/wallet-config';
import { type Account, type FeeInfo, type FormState } from '@suite-common/wallet-types';
import { type GeneralPrecomposedTransaction } from '@trezor/network-module-suite-common-types';

import { useCompose } from '#src/hooks/wallet/form/useCompose';
import { useFees } from '#src/hooks/wallet/form/useFees';

import { TradingExchangeNetworkFeeModalLayout } from './TradingExchangeNetworkFeeModalLayout';
import { TradingExchangeTronFeeLimit } from './TradingExchangeTronFeeLimit';

export type TradingExchangeNetworkFeeModalProps = {
    account: Account;
    feeInfo: FeeInfo;
    composeFormState: FormState;
    assumeNewAccount?: boolean;
    onConfirm: (composedTransactionInfo: TradingComposedTransactionInfo) => void;
    onClose: () => void;
};

type ComposedFeeLevel = Exclude<GeneralPrecomposedTransaction, { type: 'error' }>;

const isComposedFeeLevel = (
    level: GeneralPrecomposedTransaction | undefined,
): level is ComposedFeeLevel => level?.type === 'final' || level?.type === 'nonfinal';

export const TradingExchangeNetworkFeeModal = ({
    account,
    feeInfo,
    composeFormState,
    assumeNewAccount,
    onConfirm,
    onClose,
}: TradingExchangeNetworkFeeModalProps) => {
    const form = useForm<FormState>({ mode: 'onChange', defaultValues: composeFormState });
    const { formState } = form;

    const composeContext = useMemo(
        () => ({ account, network: getNetwork(account.symbol), feeInfo, assumeNewAccount }),
        [account, feeInfo, assumeNewAccount],
    );

    const { composedLevels, composeRequest, onFeeLevelChange, isLoading } = useCompose({
        ...form,
        formState,
        state: composeContext,
        defaultField: 'selectedFee',
    });

    const { changeFeeLevel } = useFees({
        ...form,
        formState,
        defaultValue: composeFormState.selectedFee ?? 'normal',
        feeInfo,
        onChange: onFeeLevelChange,
        composeRequest,
        composedLevels,
    });

    const affordableFeeInfo = useMemo(() => {
        if (!composedLevels) {
            return feeInfo;
        }

        const levels = feeInfo.levels.filter(({ label }) =>
            isComposedFeeLevel(composedLevels[label]),
        );

        return { ...feeInfo, levels };
    }, [feeInfo, composedLevels]);

    const fees = useFeesContextValue({
        account,
        control: form.control,
        feeInfo: affordableFeeInfo,
        composedLevels,
        changeFeeLevel,
        isComposing: isLoading,
    });

    const fallbackFee =
        fees.selectedFeeLevel || fees.selectedFee === 'custom'
            ? undefined
            : TRADING_FEE_LEVEL_PRIORITY.find(label =>
                  affordableFeeInfo.levels.some(level => level.label === label),
              );

    const recomposeSelectedFee = useEffectEvent(() => {
        composeRequest('selectedFee');
    });

    useEffect(() => {
        void feeInfo;
        recomposeSelectedFee();
    }, [feeInfo]);

    useLayoutEffect(() => {
        if (fallbackFee) {
            changeFeeLevel(fallbackFee);
        }
    }, [fallbackFee, changeFeeLevel]);

    const isTrc20Transfer = account.networkType === 'tron' && !!composeFormState.outputs[0]?.token;
    const composedLevel = composedLevels?.[fees.selectedFee];
    const isConfirmDisabled = isLoading || !isComposedFeeLevel(composedLevel);

    const onConfirmClick = () => {
        if (!isComposedFeeLevel(composedLevel)) {
            return;
        }

        onConfirm({
            selectedFee: fees.selectedFee,
            composed: composedLevel,
        });
        onClose();
    };

    return (
        <FormProvider {...form} formState={formState}>
            <TradingExchangeNetworkFeeModalLayout
                account={account}
                fees={fees}
                isConfirmDisabled={isConfirmDisabled}
                onConfirm={onConfirmClick}
                onClose={onClose}
                feeLevels={
                    isTrc20Transfer ? (
                        <TradingExchangeTronFeeLimit composeRequest={composeRequest} />
                    ) : undefined
                }
            />
        </FormProvider>
    );
};
