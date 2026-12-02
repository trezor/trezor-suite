import { Translation } from '@suite/intl';
import { type SignVerifyFieldProps } from '@suite-common/sign-verify';
import { Input } from '@trezor/components';

import { SignVerifySubmittedAddress } from './SignVerifySubmittedAddress';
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
    const errorKey = getValidationErrorKey(error);

    return isCompleted ? (
        <SignVerifySubmittedAddress address={value} />
    ) : (
        <Input
            label={<Translation id="TR_ADDRESS" />}
            type="text"
            value={value}
            onChange={event => onChange(event.target.value)}
            onBlur={onBlur}
            hasError={error !== undefined || hasFailedVerification}
            bottomText={errorKey && <Translation id={errorKey} />}
            data-testid="@sign-verify/select-address"
        />
    );
};
