import {
    type Control,
    type FieldPathByValue,
    type FieldValues,
    type UseFormReturn,
    useController,
    useFormState,
} from 'react-hook-form';

import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { MAX_LENGTH_SIGNATURE } from '@suite-common/sign-verify';
import { Input } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';
import { VERIFICATION_FAILED } from './signVerifyErrors';
import { type SignVerifyPage } from './types';

type SignVerifySignatureProps<TValues extends FieldValues> = {
    form: UseFormReturn<TValues, unknown, FieldValues>;
    name: FieldPathByValue<TValues, string>;
    page: SignVerifyPage;
};

export const SignVerifySignature = <TValues extends FieldValues>({
    form,
    name,
    page,
}: SignVerifySignatureProps<TValues>) => {
    // The name is checked against the form's values above, so the field can be read untyped.
    const control = form.control as Control<FieldValues>;
    const {
        field: { ref, ...signatureField },
        fieldState: { error: fieldError },
    } = useController({ control, name });
    const { errors, isSubmitSuccessful } = useFormState({ control });

    const { translationString } = useTranslation();

    const error = fieldError?.message as TranslationKey | undefined;
    const isSignPage = page === 'sign';

    return (
        <Input
            label={translationString('TR_SIGNATURE')}
            maxLength={MAX_LENGTH_SIGNATURE}
            type="text"
            innerRef={ref}
            {...signatureField}
            readOnly={isSignPage || isSubmitSuccessful}
            isDisabled={isSignPage && signatureField.value === ''}
            placeholder={
                isSignPage ? translationString('TR_SIGNATURE_AFTER_SIGNING_PLACEHOLDER') : undefined
            }
            hasError={error !== undefined || errors.root?.type === VERIFICATION_FAILED}
            bottomText={error ? <Translation id={error} /> : null}
            rightContent={
                isSubmitSuccessful ? (
                    <SignVerifyCopyButton
                        value={signatureField.value}
                        data-testid="@sign-verify/copy-signature"
                    />
                ) : undefined
            }
            data-testid="@sign-verify/signature"
        />
    );
};
