import { type ReactNode } from 'react';

import { type SignVerifyFieldProps, type SignVerifyPage } from '@suite-common/sign-verify';
import { Input, InputWrapper } from '@suite-native/atoms';
import { Translation, useTranslate } from '@suite-native/intl';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';

type SignVerifySignatureProps = SignVerifyFieldProps<string> & {
    error?: ReactNode;
    page: SignVerifyPage;
    isCompleted: boolean;
    hasFailedVerification?: boolean;
};

export const defaultSignatureErrorRenderers = {
    MinLength1: () => <Translation id="forms.errors.mixed.required" />,
    MaxLength255: () => <Translation id="forms.errors.string.max" />,
};

export const defaultNetworkSignatureErrorRenderers = {
    ...defaultSignatureErrorRenderers,
    NetworkSignature: () => <Translation id="signAndVerify.signature.invalid" />,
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
    const { translate } = useTranslate();

    const isSignPage = page === 'sign';
    const isReadOnly = isSignPage || isCompleted;

    return (
        <InputWrapper label={translate('signAndVerify.signature.label')} error={error}>
            <Input
                labelType="outsideLabel"
                // Forces a native layout reset of the multiline read-only input after a Clear.
                key={isReadOnly && value === '' ? 'read-only-empty' : null}
                placeholder={
                    isSignPage ? translate('signAndVerify.signature.placeholder') : undefined
                }
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                readOnly={isReadOnly}
                hasError={error !== undefined || hasFailedVerification}
                rightIcon={isCompleted && <SignVerifyCopyButton value={value} />}
                multiline
            />
        </InputWrapper>
    );
};
