import { Translation } from '@suite/intl';
import { Input } from '@trezor/components';

import { SignVerifyFieldError } from './SignVerifyFieldError';
import { SignVerifySubmittedAddress } from './SignVerifySubmittedAddress';
import { type SignVerifyFieldProps } from './types';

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
}: SignVerifyAddressInputProps) =>
    isCompleted ? (
        <SignVerifySubmittedAddress address={value} />
    ) : (
        <Input
            label={<Translation id="TR_ADDRESS" />}
            type="text"
            value={value}
            onChange={event => onChange(event.target.value)}
            onBlur={onBlur}
            hasError={error !== undefined || hasFailedVerification}
            bottomText={<SignVerifyFieldError error={error} />}
            data-testid="@sign-verify/select-address"
        />
    );
