import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { type SignVerifyFieldProps } from '@suite-common/sign-verify';
import { Input } from '@trezor/components';

import { SignVerifySubmittedAddress } from './SignVerifySubmittedAddress';

type SignVerifyAddressInputProps = SignVerifyFieldProps<string> & {
    error?: ReactNode;
    isCompleted: boolean;
    hasFailedVerification: boolean;
};

export const defaultAddressErrorRenderers = {
    MinLength1: () => <Translation id="TR_REQUIRED_FIELD" />,
    Address: () => <Translation id="TR_ADD_TOKEN_ADDRESS_NOT_VALID" />,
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
            bottomText={error}
            data-testid="@sign-verify/select-address"
        />
    );
