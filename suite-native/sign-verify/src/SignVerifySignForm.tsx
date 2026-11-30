import { type ReactNode, use } from 'react';

import { type SignAddress } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type SignError, type SignedMessage } from '@trezor/network-module-suite-common-types';
import { type Result } from '@trezor/type-utils';
import { throwError } from '@trezor/utils';

import {
    EMPTY_VALUES,
    SignVerifyContext,
    type SignVerifyErrors,
    type SignVerifyValues,
} from './SignVerifyContext';
import { SignVerifyForm } from './SignVerifyForm';
import { getMessageErrors } from './getMessageErrors';

type SignMessageParams<TPath extends string> = {
    device: TrezorDevice | undefined;
    path: TPath;
    message: string;
    hex: boolean;
};

const getSignErrors = (values: SignVerifyValues): SignVerifyErrors => ({
    address: values.address === '' ? 'forms.errors.mixed.required' : undefined,
    ...getMessageErrors(values),
});

type SignVerifySignFormProps<TPath extends string> = {
    defaultAddress?: SignAddress;
    // The network's check turns the picked path into its own derivation path type.
    isPath: (value: string) => value is TPath;
    sign: (params: SignMessageParams<TPath>) => Promise<Result<SignedMessage, SignError>>;
    children: ReactNode;
};

export const SignVerifySignForm = <TPath extends string>({
    defaultAddress,
    isPath,
    sign,
    children,
}: SignVerifySignFormProps<TPath>) => {
    const { page, setOutcome } = use(SignVerifyContext) ?? throwError('Missing SignVerify');

    if (page !== 'sign') {
        return null;
    }

    const submit = async (
        { path, message, hex }: SignVerifyValues,
        device: TrezorDevice | undefined,
    ) => {
        // The picker only offers the account's addresses; this only narrows the type.
        if (!isPath(path)) {
            return {};
        }

        const result = await sign({ device, path, message, hex });

        if (!result.success) {
            return {};
        }

        setOutcome(page, 'signed');

        return { signature: result.payload.signature };
    };

    const defaultValues = {
        ...EMPTY_VALUES,
        path: defaultAddress?.path ?? '',
        address: defaultAddress?.address ?? '',
    };

    return (
        <SignVerifyForm defaultValues={defaultValues} getErrors={getSignErrors} submit={submit}>
            {children}
        </SignVerifyForm>
    );
};
