import { useMemo } from 'react';
import { useForm } from 'react-hook-form';

import { Fees } from '@suite/fees';
import { Form } from '@suite/form';
import { Translation } from '@suite/intl';
import { closeModal } from '@suite/modal';
import {
    type SelectFeeChoice,
    getPermissionDeferred,
    selectConnectPopupCall,
} from '@suite-common/connect-popup';
import { sortLevels } from '@suite-common/wallet-core';
import { type Account, type FormState } from '@suite-common/wallet-types';
import { Button, Column, Modal, Text } from '@trezor/components';
import type { ComposeOutput, UiRequestSelectFee } from '@trezor/connect';
import { TypedError } from '@trezor/connect-common/src/constants/errors';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { ConnectCallSource } from '#src/components/suite/ConnectCallSource';
import { ConnectModalBackdrop } from '#src/components/suite/ConnectModalBackdrop';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useFees } from '#src/hooks/wallet/form/useFees';

import { TransactionReviewAmount } from '../TransactionReviewModal/TransactionReviewCard/TransactionReviewAmount';
import { TransactionReviewCard } from '../TransactionReviewModal/TransactionReviewCard/TransactionReviewCard';
import { TransactionReviewData } from '../TransactionReviewModal/TransactionReviewCard/TransactionReviewData';
import { TransactionReviewLine } from '../TransactionReviewModal/TransactionReviewCard/TransactionReviewLine';

interface OutputsSummaryProps {
    outputs: ComposeOutput[];
    account: Pick<Account, 'networkType' | 'symbol' | 'tokens'>;
}

const getOutputTitle = (output: ComposeOutput, index: number) => {
    if (output.type === 'opreturn') return 'OP_RETURN';

    return ('address' in output && output.address) || `#${index + 1}`;
};

export const OutputsSummary = ({ outputs, account }: OutputsSummaryProps) => (
    <Column>
        {outputs.map((output, index) => (
            <TransactionReviewCard
                key={index}
                title={getOutputTitle(output, index)}
                state="active"
                networkSymbol={account.symbol}
                isFiatVisible
            >
                {output.type === 'opreturn' && (
                    <TransactionReviewLine id={`${index}-data`}>
                        <TransactionReviewData value={output.dataHex} />
                    </TransactionReviewLine>
                )}
                {output.type === 'send-max' && (
                    <TransactionReviewLine id={`${index}-amount`}>
                        <Text>
                            <Translation id="AMOUNT_SEND_MAX" />
                        </Text>
                    </TransactionReviewLine>
                )}
                {output.type !== 'opreturn' && output.type !== 'send-max' && !!output.amount && (
                    <TransactionReviewLine id={`${index}-amount`}>
                        <TransactionReviewAmount value={output.amount} />
                    </TransactionReviewLine>
                )}
            </TransactionReviewCard>
        ))}
    </Column>
);

interface SelectAccountModalProps {
    data: UiRequestSelectFee['payload'];
}

const getSelectFeeData = ({ coinInfo, feeLevels, blockTime }: UiRequestSelectFee['payload']) => {
    const { shortcut, minFeeSatoshiKb, maxFeeSatoshiKb } = coinInfo;
    const minFee = minFeeSatoshiKb / 1000;
    const maxFee = maxFeeSatoshiKb / 1000;
    const symbol = shortcut.toLowerCase() as NetworkSymbol;

    const levels = feeLevels.filter(({ label }) => label !== 'low').sort(sortLevels); // 'low' option is hidden in Suite
    const defaultLevel = levels.find(l => l.label === 'normal') ?? levels[0]; // use preferably normal level as default, fall back to any other
    const selectedFee = defaultLevel?.label ?? 'normal';
    const feePerUnit = selectedFee === 'custom' ? defaultLevel?.feePerUnit : undefined;

    return {
        account: { networkType: 'bitcoin' as const, symbol, tokens: [] },
        feeInfo: { levels, minFee, maxFee, minPriorityFee: -1, blockHeight: 0, blockTime },
        defaultValues: { outputs: [], selectedFee, feePerUnit },
    };
};

export const SelectFeeModal = ({ data }: SelectAccountModalProps) => {
    const { dispatch } = useServices(injectDispatch);
    const popupCall = useSelector(selectConnectPopupCall);

    const { account, feeInfo, defaultValues } = useMemo(() => getSelectFeeData(data), [data]);

    const methods = useForm<FormState>({ defaultValues });

    // Keep `formState` as its own binding: the spread object is a react-hook-form ref that
    // never changes identity, so without it the React Compiler caches the `useFees` argument
    // once and `useFees` reads validation errors frozen at their first-render value.
    const { formState } = methods;

    const { changeFeeLevel } = useFees({
        ...methods,
        formState,
        defaultValue: defaultValues.selectedFee,
        feeInfo,
        composeRequest: () => {},
    });

    const {
        handleSubmit,
        formState: { errors },
    } = methods;

    const onReceiveFee = (choice: SelectFeeChoice | null) => {
        if (choice) {
            getPermissionDeferred().resolve(choice);
        } else {
            getPermissionDeferred().reject(TypedError('Method_Cancel'));
        }
        dispatch(closeModal());
    };

    const onSend = handleSubmit(data => {
        const { selectedFee, feePerUnit } = data;
        if (selectedFee === 'custom') {
            onReceiveFee({ type: 'select-fee-custom', value: feePerUnit });
        } else {
            onReceiveFee({ type: 'select-fee', value: selectedFee ?? 'normal' });
        }
    });
    const onChangeAccount = () => {
        onReceiveFee({ type: 'change-account' });
    };
    const onClose = () => {
        onReceiveFee(null);
    };

    return (
        <ConnectModalBackdrop onClick={onClose} canSwitchDevice>
            <Modal.ModalBase
                onCancel={onClose}
                onBackClick={onChangeAccount}
                intent="brand"
                heading={<Translation id="TR_SELECT_FEE" />}
                description={
                    <>
                        <ConnectCallSource />
                    </>
                }
                bottomContent={
                    <>
                        <Button onClick={onSend} isDisabled={!errors} intent="brand">
                            <Translation id="TR_CONTINUE" />
                        </Button>
                        <Button onClick={onClose} intent="neutral" priority="secondary">
                            <Translation id="TR_CANCEL" />
                        </Button>
                    </>
                }
            >
                <Form form={methods} formState={formState}>
                    <Column gap={16}>
                        {/* sendTransaction's popup flow shows this modal in the picker's state */}
                        {popupCall?.state === 'select-account' && popupCall.payload?.outputs && (
                            <OutputsSummary account={account} outputs={popupCall.payload.outputs} />
                        )}
                        <Fees account={account} feeInfo={feeInfo} changeFeeLevel={changeFeeLevel} />
                    </Column>
                </Form>
            </Modal.ModalBase>
        </ConnectModalBackdrop>
    );
};
