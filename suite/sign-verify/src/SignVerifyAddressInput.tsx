import { Translation, type TranslationKey } from '@suite/intl';
import { Input } from '@trezor/components';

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
            bottomText={error && <Translation id={error as TranslationKey} />}
            data-testid="@sign-verify/select-address"
        />
    );
