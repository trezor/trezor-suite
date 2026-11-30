import { type ReactNode } from 'react';
import { type FieldValues, type UseFormReturn } from 'react-hook-form';

import { type TrezorDevice } from '@suite-common/suite-types';
import { type SignError } from '@trezor/network-module-suite-common-types';
import { type Result } from '@trezor/type-utils';

import { SignVerifyForm } from './SignVerifyForm';
import { type SignVerifyPage } from './types';

type SignVerifySignFormProps<TValues extends FieldValues, TOutput extends FieldValues> = {
    form: UseFormReturn<TValues, unknown, TOutput>;
    // Fills the form's signature fields on success; the form only needs to know whether it failed.
    sign: (
        values: TOutput,
        device: TrezorDevice | undefined,
    ) => Promise<Result<unknown, SignError>>;
    onPageChange?: (page: SignVerifyPage) => void;
    children: ReactNode;
};

export const SignVerifySignForm = <TValues extends FieldValues, TOutput extends FieldValues>({
    form,
    sign,
    onPageChange,
    children,
}: SignVerifySignFormProps<TValues, TOutput>) => {
    const submit = async (values: TOutput, device: TrezorDevice | undefined) => {
        const result = await sign(values, device);

        if (!result.success) {
            // The root error keeps the cancelled or failed signing from counting as a
            // successful submit.
            form.setError('root', { type: result.error.type });
        }
    };

    return (
        <SignVerifyForm page="sign" onPageChange={onPageChange} form={form} submit={submit}>
            {children}
        </SignVerifyForm>
    );
};
