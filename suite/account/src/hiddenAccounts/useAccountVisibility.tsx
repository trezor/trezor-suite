import { type ReactNode, useCallback, useState } from 'react';
import { useSelector } from 'react-redux';

import { featureUsed } from '@suite/feature-feedback';
import { suiteSyncErrorHandler } from '@suite/suite-sync';
import { injectUpdateAccountVisibility } from '@suite-common/suite-sync-types';
import { type Account } from '@suite-common/wallet-types';
import { hasAccountAnyFunds } from '@suite-common/wallet-utils';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { HideAccountWithBalanceModal } from './HideAccountWithBalanceModal';
import {
    type HiddenAccountsRootState,
    selectCanChangeAccountVisibility,
    selectIsAccountHidden,
} from './hiddenAccountsSelectors';

type AccountVisibility = {
    /** False when the account's wallet cannot store the change, so the action is not offered. */
    canChangeVisibility: boolean;
    isHidden: boolean;
    toggleAccountVisibility: () => void;
    /** Asks before hiding an account with funds; render it next to the hide action. */
    confirmationModal: ReactNode;
};

export const useAccountVisibility = (account: Account | null): AccountVisibility => {
    const { updateAccountVisibility, dispatch } = useServices(
        injectUpdateAccountVisibility,
        injectDispatch,
    );
    const [isConfirmationShown, setIsConfirmationShown] = useState(false);

    const canChangeVisibility = useSelector((state: HiddenAccountsRootState) =>
        account ? selectCanChangeAccountVisibility(state, account.deviceState) : false,
    );
    const isHidden = useSelector((state: HiddenAccountsRootState) =>
        account ? selectIsAccountHidden(state, account) : false,
    );

    const writeVisibility = useCallback(
        async (isHiddenNext: boolean) => {
            if (!account) return;

            const result = await updateAccountVisibility({
                deviceStaticSessionId: account.deviceState,
                accountKey: account.key,
                isHidden: isHiddenNext,
            });

            if (!result.success) {
                suiteSyncErrorHandler({
                    error: result.error,
                    dispatch,
                    deviceStaticSessionId: account.deviceState,
                });

                return;
            }

            dispatch(featureUsed('hide-accounts'));
        },
        [account, dispatch, updateAccountVisibility],
    );

    const toggleAccountVisibility = useCallback(() => {
        if (!account) return;

        if (!isHidden && hasAccountAnyFunds(account)) {
            setIsConfirmationShown(true);

            return;
        }

        writeVisibility(!isHidden);
    }, [account, isHidden, writeVisibility]);

    const confirmationModal = isConfirmationShown ? (
        <HideAccountWithBalanceModal
            onConfirm={() => {
                setIsConfirmationShown(false);
                writeVisibility(true);
            }}
            onCancel={() => setIsConfirmationShown(false)}
        />
    ) : null;

    return { canChangeVisibility, isHidden, toggleAccountVisibility, confirmationModal };
};
