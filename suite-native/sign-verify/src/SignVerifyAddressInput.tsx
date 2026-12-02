import { type SignVerifyFieldProps } from '@suite-common/sign-verify';
import { Input, InputWrapper } from '@suite-native/atoms';
import { useTranslate } from '@suite-native/intl';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';
import { getValidationErrorKey } from './getValidationErrorKey';

type SignVerifyAddressInputProps = SignVerifyFieldProps<string> & {
    isCompleted: boolean;
    hasFailedVerification: boolean;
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
        <InputWrapper
            label={translate('signAndVerify.address.label')}
            error={getValidationErrorKey(error)}
        >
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
