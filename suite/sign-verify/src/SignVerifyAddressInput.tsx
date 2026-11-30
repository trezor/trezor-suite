import { useFormContext, useWatch } from 'react-hook-form';

import { Translation, type TranslationKey } from '@suite/intl';
import { Input } from '@trezor/components';

import { SignVerifySubmittedAddress } from './SignVerifySubmittedAddress';
import { type SignVerifyValues, VERIFICATION_FAILED } from './SignVerifyValues';

export const SignVerifyAddressInput = () => {
    const {
        register,
        control,
        formState: { errors, isSubmitSuccessful },
    } = useFormContext<SignVerifyValues>();
    const address = useWatch({ control, name: 'address' });

    if (isSubmitSuccessful) {
        return <SignVerifySubmittedAddress address={address} />;
    }

    const { ref, ...addressField } = register('address');
    const error = errors.address?.message as TranslationKey | undefined;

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
