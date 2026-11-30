import { type ReactNode } from 'react';
import { type UseFormReturn } from 'react-hook-form';

import { type TrezorDevice } from '@suite-common/suite-types';
import { type SignError, type SignedMessage } from '@trezor/network-module-suite-common-types';
import { type Result } from '@trezor/type-utils';

import { SignVerifyForm } from './SignVerifyForm';
import { type SignVerifyValues } from './SignVerifyValues';
import { type SignVerifyPage } from './types';

type SignMessageParams = {
    device: TrezorDevice | undefined;
    path: string;
    address: string;
    message: string;
    hex: boolean;
    format: string;
};

type SignVerifySignFormProps = {
    form: UseFormReturn<SignVerifyValues>;
    sign: (params: SignMessageParams) => Promise<Result<SignedMessage, SignError>>;
    onPageChange?: (page: SignVerifyPage) => void;
    children: ReactNode;
};

export const SignVerifySignForm = ({
    form,
    sign,
    onPageChange,
    children,
}: SignVerifySignFormProps) => {
    const submit = async (
        { path, address, message, hex, format }: SignVerifyValues,
        device: TrezorDevice | undefined,
    ) => {
        const result = await sign({ device, path, address, message, hex, format });

        if (!result.success) {
            // The root error keeps the cancelled or failed signing from counting as a successful
            // submit.
            form.setError('root', { type: result.error.type });

            return;
        }

        form.setValue('signature', result.payload.signature);
        form.setValue('pubKey', result.payload.pubKey ?? '');
    };

    return (
        <SignVerifyForm page="sign" onPageChange={onPageChange} form={form} submit={submit}>
            {children}
        </SignVerifyForm>
    );
};
