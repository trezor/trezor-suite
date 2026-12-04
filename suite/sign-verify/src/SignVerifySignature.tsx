import { type ReactNode } from 'react';

import { Translation, useTranslation } from '@suite/intl';
import { MAX_LENGTH_SIGNATURE } from '@suite-common/sign-verify';
import { type SignVerifyFieldProps, type SignVerifyPage } from '@suite-common/sign-verify';
import { Input } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';

type SignVerifySignatureProps = SignVerifyFieldProps<string> & {
    error?: ReactNode;
    page: SignVerifyPage;
    isCompleted: boolean;
    hasFailedVerification?: boolean;
};

export const defaultSignatureErrorRenderers = {
    MinLength1: () => <Translation id="TR_REQUIRED_FIELD" />,
    MaxLength255: () => <Translation id="TR_TOO_LONG" />,
};

export const defaultNetworkSignatureErrorRenderers = {
    ...defaultSignatureErrorRenderers,
    NetworkSignature: () => <Translation id="TR_SIGNATURE_NOT_VALID" />,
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
            bottomText={error}
            rightContent={
                isCompleted ? (
                    <SignVerifyCopyButton value={value} data-testid="@sign-verify/copy-signature" />
                ) : undefined
            }
            data-testid="@sign-verify/signature"
        />
    );
};
