import { Translation, useTranslation } from '@suite/intl';
import { MAX_LENGTH_SIGNATURE } from '@suite-common/sign-verify';
import { type SignVerifyFieldProps, type SignVerifyPage } from '@suite-common/sign-verify';
import { Input } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';
import { getValidationErrorKey } from './getValidationErrorKey';

type SignVerifySignatureProps = SignVerifyFieldProps<string> & {
    page: SignVerifyPage;
    isCompleted: boolean;
    hasFailedVerification?: boolean;
};

export const SignVerifySignature = ({
    value,
    onChange,
    onBlur,
    error,
    page,
    isCompleted,
    hasFailedVerification = false,
}: SignVerifySignatureProps) => {
    const errorKey = getValidationErrorKey(error);
    const { translationString } = useTranslation();

    const isSignPage = page === 'sign';

    return (
        <Input
            label={translationString('TR_SIGNATURE')}
            maxLength={MAX_LENGTH_SIGNATURE}
            type="text"
            value={value}
            onChange={event => onChange(event.target.value)}
            onBlur={onBlur}
            readOnly={isSignPage || isCompleted}
            isDisabled={isSignPage && value === ''}
            placeholder={
                isSignPage ? translationString('TR_SIGNATURE_AFTER_SIGNING_PLACEHOLDER') : undefined
            }
            hasError={error !== undefined || hasFailedVerification}
            bottomText={errorKey && <Translation id={errorKey} />}
            rightContent={
                isCompleted ? (
                    <SignVerifyCopyButton value={value} data-testid="@sign-verify/copy-signature" />
                ) : undefined
            }
            data-testid="@sign-verify/signature"
        />
    );
};
