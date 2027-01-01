import { useFormState, useWatch } from 'react-hook-form';

import { selectAccounts, useResolveNamedAddress } from '@suite-common/wallet-core';
import { findAccountsByAddress, tryGetAccountIdentity } from '@suite-common/wallet-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useSendFormContext } from '#src/hooks/wallet/useSendForm';

/** What the address input of `outputId` points to, read from the send form so hints need no props. */
export const useRecipient = (outputId: number) => {
    const { account, control } = useSendFormContext();
    const inputName = `outputs.${outputId}.address` as const;
    const address = useWatch({
        control,
        name: inputName,
        defaultValue: '',
    });
    const { errors } = useFormState({ control, name: inputName });
    // The send form resolves the same name, so this reads the cached query.
    const namedAddress = useResolveNamedAddress(
        address,
        account.symbol,
        tryGetAccountIdentity(account),
    );
    // A typed name belongs to an own account when the address it resolves to does.
    const recipientAddress = namedAddress.resolvedAddress ?? address;
    const accounts = useSelector(selectAccounts);
    const ownAccount = recipientAddress
        ? findAccountsByAddress(account.symbol, recipientAddress, accounts)[0]
        : undefined;

    return {
        account,
        address,
        // The input shows the error instead, so the user fixes the address first.
        hasError: !!errors.outputs?.[outputId]?.address,
        namedAddress,
        recipientAddress,
        ownAccount,
    };
};
