import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectTradingExchangeSelectedQuoteSwapSlippage } from '@suite-common/trading';
import {
    type SerializedTx,
    selectSendFormReviewButtonRequestsCount,
} from '@suite-common/wallet-core';
import { type Account, type FormState, type YieldClaimReward } from '@suite-common/wallet-types';
import {
    constructTransactionReviewOutputsOptional,
    getDecreaseOutputId,
    getStakeType,
    isDeviceReviewOnlyTransaction,
    isRbfBumpFeeTransaction,
    isRbfTransaction,
} from '@suite-common/wallet-utils';
import { Column } from '@trezor/components';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import { ReplaceByFeeFailedOriginalTxConfirmed } from '../../UserContextModal/TxDetailModal/ReplaceByFeeFailedOriginalTxConfirmed';
import { TransactionReviewDetails } from '../TransactionReviewDetails';
import { TransactionReviewOutputList } from './TransactionReviewOutputList';
import { TransactionReviewFollowDevice } from '../TransactionReviewFollowDevice';

type TransactionReviewModalContentProps = {
    deviceKey: DeviceKey | undefined;
    account: Account;
    precomposedTx: GeneralPrecomposedTransactionFinal;
    precomposedForm: FormState;
    vaultName?: string;
    availableRewards?: YieldClaimReward[];
    isSending: boolean;
    onTryAgain: (cancel: boolean) => void;
    reviewStep: number;
    serializedTx?: SerializedTx;
    areDetailsVisible: boolean;
    hasTxReviewExpired: boolean;
    deadline: number;
    isRbfConfirmedError?: boolean;
};

export const TransactionReviewModalContent = ({
    deviceKey,
    account,
    precomposedTx,
    areDetailsVisible,
    serializedTx,
    reviewStep,
    precomposedForm,
    vaultName,
    availableRewards,
    onTryAgain,
    isSending,
    deadline,
    isRbfConfirmedError,
}: TransactionReviewModalContentProps) => {
    const { symbol, networkType } = account;
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const swapSlippage = useSelector(selectTradingExchangeSelectedQuoteSwapSlippage);

    const isBumpFeeRbfAction =
        precomposedTx !== undefined && isRbfBumpFeeTransaction(precomposedTx);

    const decreaseOutputId = getDecreaseOutputId(precomposedTx, precomposedForm);

    const buttonRequestsCount = useSelector((state: DeviceRootState) =>
        selectSendFormReviewButtonRequestsCount(state, device?.path, symbol, decreaseOutputId),
    );

    const outputs = useMemo(
        () =>
            constructTransactionReviewOutputsOptional({
                account,
                availableRewards,
                decreaseOutputId,
                device,
                precomposedForm,
                precomposedTx,
                vaultName,
                swapSlippage,
            }),
        [
            account,
            availableRewards,
            decreaseOutputId,
            device,
            precomposedForm,
            precomposedTx,
            vaultName,
            swapSlippage,
        ],
    );

    const stakeType = getStakeType(precomposedForm);

    if (areDetailsVisible) {
        return <TransactionReviewDetails tx={precomposedTx} txHash={serializedTx?.tx} />;
    }

    if (isDeviceReviewOnlyTransaction(precomposedTx)) {
        return <TransactionReviewFollowDevice deviceKey={deviceKey} isSigned={!!serializedTx} />;
    }

    if (isRbfConfirmedError && isRbfTransaction(precomposedTx)) {
        return (
            <ReplaceByFeeFailedOriginalTxConfirmed
                type={precomposedTx.rbfType}
                networkType={networkType}
            />
        );
    }

    return (
        <Column gap={16}>
            <TransactionReviewOutputList
                deviceKey={deviceKey}
                account={account}
                precomposedTx={precomposedTx}
                precomposedForm={precomposedForm}
                signedTx={serializedTx}
                outputs={outputs}
                buttonRequestsCount={buttonRequestsCount}
                isRbfAction={isBumpFeeRbfAction}
                reviewStep={reviewStep}
                isSending={isSending}
                stakeType={stakeType || undefined}
                deadline={deadline}
                onTryAgain={onTryAgain}
            />
        </Column>
    );
};
