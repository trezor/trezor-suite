import { useStore } from '@tanstack/react-form';

import { Translation } from '@suite/intl';
import { Input } from '@trezor/components';

import { SignVerifySubmittedAddress } from './SignVerifySubmittedAddress';
import { useFieldContext, useFormContext } from './signVerifyFormContexts';
import {
    getFieldError,
    selectHasFailedVerification,
    selectIsCompleted,
} from './signVerifyFormState';

export const SignVerifyAddressInput = () => {
    const field = useFieldContext<string>();
    const form = useFormContext();
    const isCompleted = useStore(form.store, selectIsCompleted);
    const hasFailedVerification = useStore(form.store, selectHasFailedVerification);

    if (isCompleted) {
        return <SignVerifySubmittedAddress address={field.state.value} />;
    }

    const error = getFieldError(field.state.meta);

    return (
        <Input
            label={<Translation id="TR_ADDRESS" />}
            type="text"
            value={field.state.value}
            onChange={event => field.handleChange(event.target.value)}
            onBlur={field.handleBlur}
            hasError={error !== undefined || hasFailedVerification}
            bottomText={error ? <Translation id={error} /> : null}
            data-testid="@sign-verify/select-address"
        />
    );
};
