import { useFormState, useWatch } from 'react-hook-form';

import { useTranslation } from '@suite/intl';
import { Input } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';
import { type SignVerifyValues } from './SignVerifyValues';

export const SignVerifyPublicKey = () => {
    const { isSubmitSuccessful } = useFormState<SignVerifyValues>();
    const pubKey = useWatch<SignVerifyValues, 'pubKey'>({ name: 'pubKey' });

    const { translationString } = useTranslation();

    return (
        <Input
            label={translationString('TR_PUBLIC_KEY')}
            type="text"
            readOnly
            isDisabled={pubKey === ''}
            placeholder={translationString('TR_SIGNATURE_AFTER_SIGNING_PLACEHOLDER')}
            value={pubKey}
            rightContent={
                isSubmitSuccessful ? (
                    <SignVerifyCopyButton value={pubKey} data-testid="@sign-verify/copy-pubkey" />
                ) : undefined
            }
            data-testid="@sign-verify/pubKey"
        />
    );
};
