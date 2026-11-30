import { useStore } from '@tanstack/react-form';

import { useTranslation } from '@suite/intl';
import { Input } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';
import { useFieldContext, useFormContext } from './signVerifyFormContexts';
import { selectIsCompleted } from './signVerifyFormState';

export const SignVerifyPublicKey = () => {
    const field = useFieldContext<string>();
    const form = useFormContext();
    const isCompleted = useStore(form.store, selectIsCompleted);

    const { translationString } = useTranslation();

    const { value } = field.state;

    return (
        <Input
            label={translationString('TR_PUBLIC_KEY')}
            type="text"
            readOnly
            isDisabled={value === ''}
            placeholder={translationString('TR_SIGNATURE_AFTER_SIGNING_PLACEHOLDER')}
            value={value}
            rightContent={
                isCompleted ? (
                    <SignVerifyCopyButton value={value} data-testid="@sign-verify/copy-pubkey" />
                ) : undefined
            }
            data-testid="@sign-verify/pubKey"
        />
    );
};
