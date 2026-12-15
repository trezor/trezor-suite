import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { selectTransactionConfirmations } from '@suite-common/wallet-core';
import { type Account, type ChainedTransactions } from '@suite-common/wallet-types';
import { type PendingEvmNonceStatus } from '@suite-common/wallet-utils';
import { Modal } from '@trezor/components';
import { type WalletAccountTransactionWithRequiredRbfParams } from '@trezor/network-module-suite-common-types';

import { useSelector } from '#src/hooks/suite/useSelector';
import { RbfContext, useRbf } from '#src/hooks/wallet/useRbfForm';

import { ChangeFee } from './ChangeFee';
import { ReplaceTxButton } from './ReplaceTxButton';
import { ReplaceByFeeFailedOriginalTxConfirmed } from '../ReplaceByFeeFailedOriginalTxConfirmed';
import { TxDetailModalBase } from '../TxDetailModalBase';

type BumpFeeModalProps = {
    tx: WalletAccountTransactionWithRequiredRbfParams;
    onCancel: () => void;
    onBackClick: () => void;
    onShowChained: () => void;
    chainedTxs?: ChainedTransactions;
    account: Account;
    nonceStatus?: PendingEvmNonceStatus;
    nextNonce?: number;
};

export const BumpFeeModal = ({
    tx,
    onCancel,
    onBackClick,
    onShowChained,
    chainedTxs,
    account,
    nonceStatus,
    nextNonce,
}: BumpFeeModalProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const contextValues = useRbf({ rbfParams: tx.rbfParams, chainedTxs, account });

    const confirmations = useSelector(state =>
        selectTransactionConfirmations(state, tx.txid, account.key),
    );

    const isTxConfirmed = confirmations > 0;

    return (
        <RbfContext.Provider value={contextValues}>
            <TxDetailModalBase
                tx={tx}
                onCancel={onCancel}
                heading={<Translation id="TR_TRANSACTION_DETAILS" />}
                bottomContent={
                    isTxConfirmed ? (
                        <Modal.Button intent="neutral" priority="secondary" onClick={onCancel}>
                            <Translation id="TR_CLOSE_WINDOW" />
                        </Modal.Button>
                    ) : (
                        <ReplaceTxButton deviceKey={selectedDeviceKey} />
                    )
                }
                onBackClick={onBackClick}
                nonceStatus={nonceStatus}
                nextNonce={nextNonce}
            >
                {isTxConfirmed ? (
                    <ReplaceByFeeFailedOriginalTxConfirmed
                        type="bump-fee"
                        networkType={account.networkType}
                    />
                ) : (
                    <ChangeFee tx={tx} showChained={onShowChained} />
                )}
            </TxDetailModalBase>
        </RbfContext.Provider>
    );
};
