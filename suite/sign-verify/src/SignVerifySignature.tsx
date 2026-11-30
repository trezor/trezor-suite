import { useStore } from '@tanstack/react-form';

import { Translation, useTranslation } from '@suite/intl';
import { MAX_LENGTH_SIGNATURE } from '@suite-common/sign-verify';
import { Input } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';
import { useFieldContext, useFormContext } from './signVerifyFormContexts';
import {
    getFieldError,
    selectHasFailedVerification,
    selectIsCompleted,
} from './signVerifyFormState';
import { type SignVerifyPage } from './types';

type SignVerifySignatureProps = {
    page: SignVerifyPage;
};

export const SignVerifySignature = ({ page }: SignVerifySignatureProps) => {
    const field = useFieldContext<string>();
    const form = useFormContext();
    const isCompleted = useStore(form.store, selectIsCompleted);
    const hasFailedVerification = useStore(form.store, selectHasFailedVerification);

    const { translationString } = useTranslation();

    const { value } = field.state;
    const error = getFieldError(field.state.meta);
    const isSignPage = page === 'sign';

    return (
        <Input
            label={translationString('TR_SIGNATURE')}
            maxLength={MAX_LENGTH_SIGNATURE}
            type="text"
            value={value}
            onChange={event => field.handleChange(event.target.value)}
            onBlur={field.handleBlur}
            readOnly={isSignPage || isCompleted}
            isDisabled={isSignPage && value === ''}
            placeholder={
                isSignPage ? translationString('TR_SIGNATURE_AFTER_SIGNING_PLACEHOLDER') : undefined
            }
            hasError={error !== undefined || hasFailedVerification}
            bottomText={error ? <Translation id={error} /> : null}
            rightContent={
                isCompleted ? (
                    <SignVerifyCopyButton value={value} data-testid="@sign-verify/copy-signature" />
                ) : undefined
            }
            data-testid="@sign-verify/signature"
        />
    );
};
