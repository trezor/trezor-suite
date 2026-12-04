import { type ReactNode } from 'react';

import { type SignVerifyFieldProps } from '@suite-common/sign-verify';
import { Input, InputWrapper } from '@suite-native/atoms';
import { Translation, useTranslate } from '@suite-native/intl';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';

type SignVerifyAddressInputProps = SignVerifyFieldProps<string> & {
    error?: ReactNode;
    isCompleted: boolean;
    hasFailedVerification: boolean;
};

export const defaultAddressErrorRenderers = {
    MinLength1: () => <Translation id="forms.errors.mixed.required" />,
    Address: () => <Translation id="signAndVerify.address.invalid" />,
};

export const SignVerifyAddressInput = ({
    value,
    onChange,
    onBlur,
    error,
    isCompleted,
    hasFailedVerification,
}: SignVerifyAddressInputProps) => {
    const { translate } = useTranslate();

    return (
        <InputWrapper label={translate('signAndVerify.address.label')} error={error}>
            <Input
                labelType="outsideLabel"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                readOnly={isCompleted}
                hasError={error !== undefined || hasFailedVerification}
                rightIcon={isCompleted && <SignVerifyCopyButton value={value} />}
            />
        </InputWrapper>
    );
};
