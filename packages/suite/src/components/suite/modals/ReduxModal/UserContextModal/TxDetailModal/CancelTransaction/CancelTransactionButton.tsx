import { useState } from 'react';

import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { selectIsSendFormSigning } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Modal } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { signAndPushSendFormTransactionThunk } from '#src/actions/wallet/send/sendFormThunks';
import { useSelector } from '#src/hooks/suite/useSelector';
import { useCancelTxContext } from '#src/hooks/wallet/useCancelTxContext';

type CancelTransactionButtonProps = {
    account: Account;
    onSuccess?: () => void;
};

export const CancelTransactionButton = ({ account, onSuccess }: CancelTransactionButtonProps) => {
    const { device, isLocked } = useDevice();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const isSigning = useSelector(selectIsSendFormSigning);

    const { dispatch } = useServices(injectDispatch);
    const { composedCancelTx, cancelFormState } = useCancelTxContext();

    const handleCancelTx = async () => {
        if (composedCancelTx === null || cancelFormState === null) return;

        setIsSubmitting(true);
        try {
            const result = await dispatch(
                signAndPushSendFormTransactionThunk({
                    formState: cancelFormState,
                    precomposedTransaction: composedCancelTx,
                    selectedAccount: account,
                }),
            ).unwrap();

            if (result?.success) {
                onSuccess?.();
            }
        } catch {
            // errors are handled via toast notifications
        } finally {
            setIsSubmitting(false);
        }
    };

    const isDisabled =
        isLocked() ||
        !device ||
        !device?.available ||
        composedCancelTx === null ||
        cancelFormState === null ||
        isSigning ||
        isSubmitting;

    return (
        <Modal.Button
            data-testid="@send/cancel-tx-button"
            isDisabled={isDisabled}
            isLoading={isSubmitting}
            onClick={handleCancelTx}
            intent="critical"
        >
            <Translation id="TR_CANCEL_TX_BUTTON" />
        </Modal.Button>
    );
};
