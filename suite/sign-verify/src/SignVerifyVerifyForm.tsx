import { type ReactNode } from 'react';
import { type UseFormReturn } from 'react-hook-form';

import { type TrezorDevice } from '@suite-common/suite-types';
import { type VerifyError } from '@trezor/network-module-suite-common-types';
import { type Result, exhaustive } from '@trezor/type-utils';

import { SignVerifyForm } from './SignVerifyForm';
import { type SignVerifyValues, VERIFICATION_FAILED } from './SignVerifyValues';
import { type SignVerifyPage } from './types';

type VerifyMessageParams = {
    device: TrezorDevice | undefined;
    address: string;
    message: string;
    signature: string;
    hex: boolean;
};

type SignVerifyVerifyFormProps = {
    form: UseFormReturn<SignVerifyValues>;
    verify: (params: VerifyMessageParams) => Promise<Result<void, VerifyError>>;
    onPageChange: (page: SignVerifyPage) => void;
    children: ReactNode;
};

export const SignVerifyVerifyForm = ({
    form,
    verify,
    onPageChange,
    children,
}: SignVerifyVerifyFormProps) => {
    const submit = async (
        { address, message, signature, hex }: SignVerifyValues,
        device: TrezorDevice | undefined,
    ) => {
        const result = await verify({ device, address, message, signature, hex });

        if (result.success) {
            return;
        }

        switch (result.error.type) {
            // Cancelling on the device leaves the form as it was: nothing failed to verify. The
            // root error only keeps the submit from counting as successful.
            case 'DeviceCancelled':
                form.setError('root', { type: result.error.type });
                break;
            case 'DeviceError':
            case 'DeviceNotConnectedError':
            case 'SignVerifyNotSupported':
                form.setError('root', { type: VERIFICATION_FAILED });
                break;
            default:
                exhaustive(result.error);
        }
    };

    return (
        <SignVerifyForm page="verify" onPageChange={onPageChange} form={form} submit={submit}>
            {children}
        </SignVerifyForm>
    );
};
