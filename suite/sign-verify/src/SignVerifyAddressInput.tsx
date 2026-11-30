import {
    type Control,
    type FieldPathByValue,
    type FieldValues,
    type UseFormReturn,
    useController,
    useFormState,
} from 'react-hook-form';

import { Translation, type TranslationKey } from '@suite/intl';
import { Input } from '@trezor/components';

import { SignVerifySubmittedAddress } from './SignVerifySubmittedAddress';
import { VERIFICATION_FAILED } from './signVerifyErrors';

type SignVerifyAddressInputProps<TValues extends FieldValues> = {
    form: UseFormReturn<TValues, unknown, FieldValues>;
    name: FieldPathByValue<TValues, string>;
};

export const SignVerifyAddressInput = <TValues extends FieldValues>({
    form,
    name,
}: SignVerifyAddressInputProps<TValues>) => {
    // The name is checked against the form's values above, so the field can be read untyped.
    const control = form.control as Control<FieldValues>;
    const {
        field: { ref, ...addressField },
        fieldState: { error: fieldError },
    } = useController({ control, name });
    const { errors, isSubmitSuccessful } = useFormState({ control });

    if (isSubmitSuccessful) {
        return <SignVerifySubmittedAddress address={addressField.value} />;
    }

    const error = fieldError?.message as TranslationKey | undefined;

    return (
        <Input
            label={<Translation id="TR_ADDRESS" />}
            type="text"
            innerRef={ref}
            {...addressField}
            hasError={error !== undefined || errors.root?.type === VERIFICATION_FAILED}
            bottomText={error ? <Translation id={error} /> : null}
            data-testid="@sign-verify/select-address"
        />
    );
};
