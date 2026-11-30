import {
    type Control,
    type FieldPathByValue,
    type FieldValues,
    type UseFormReturn,
    useFormState,
    useWatch,
} from 'react-hook-form';

import { useTranslation } from '@suite/intl';
import { Input } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';

type SignVerifyPublicKeyProps<TValues extends FieldValues> = {
    form: UseFormReturn<TValues, unknown, FieldValues>;
    name: FieldPathByValue<TValues, string>;
};

export const SignVerifyPublicKey = <TValues extends FieldValues>({
    form,
    name,
}: SignVerifyPublicKeyProps<TValues>) => {
    // The name is checked against the form's values above, so the field can be read untyped.
    const control = form.control as Control<FieldValues>;
    const pubKey: string = useWatch({ control, name });
    const { isSubmitSuccessful } = useFormState({ control });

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
