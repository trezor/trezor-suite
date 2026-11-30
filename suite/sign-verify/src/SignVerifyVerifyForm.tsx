import { type ReactNode } from 'react';
import { type FieldValues, type UseFormReturn } from 'react-hook-form';

import { type TrezorDevice } from '@suite-common/suite-types';
import { type VerifyError } from '@trezor/network-module-suite-common-types';
import { type Result, exhaustive } from '@trezor/type-utils';

import { SignVerifyForm } from './SignVerifyForm';
import { VERIFICATION_FAILED } from './signVerifyErrors';
import { type SignVerifyPage } from './types';

type SignVerifyVerifyFormProps<TValues extends FieldValues, TOutput extends FieldValues> = {
    form: UseFormReturn<TValues, unknown, TOutput>;
    verify: (
        values: TOutput,
        device: TrezorDevice | undefined,
    ) => Promise<Result<void, VerifyError>>;
    onPageChange: (page: SignVerifyPage) => void;
    children: ReactNode;
};

export const SignVerifyVerifyForm = <TValues extends FieldValues, TOutput extends FieldValues>({
    form,
    verify,
    onPageChange,
    children,
}: SignVerifyVerifyFormProps<TValues, TOutput>) => {
    const submit = async (values: TOutput, device: TrezorDevice | undefined) => {
        const result = await verify(values, device);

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
