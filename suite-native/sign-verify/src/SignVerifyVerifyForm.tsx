import { type ReactNode, use } from 'react';

import { MAX_LENGTH_SIGNATURE } from '@suite-common/sign-verify';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type VerifyError } from '@trezor/network-module-suite-common-types';
import { type Result, exhaustive } from '@trezor/type-utils';
import { throwError } from '@trezor/utils';

import {
    EMPTY_VALUES,
    SignVerifyContext,
    type SignVerifyErrors,
    type SignVerifyValues,
} from './SignVerifyContext';
import { SignVerifyForm } from './SignVerifyForm';
import { getMessageErrors } from './getMessageErrors';

type VerifyMessageParams<TAddress extends string, TSignature extends string> = {
    device: TrezorDevice | undefined;
    address: TAddress;
    message: string;
    signature: TSignature;
    hex: boolean;
};

const getAddressError = (address: string, isAddress: (value: string) => boolean) => {
    if (address === '') {
        return 'forms.errors.mixed.required';
    }

    return isAddress(address) ? undefined : 'signAndVerify.address.invalid';
};

const getSignatureError = (signature: string, isSignature: (value: string) => boolean) => {
    if (signature === '') {
        return 'forms.errors.mixed.required';
    }

    if (signature.length > MAX_LENGTH_SIGNATURE) {
        return 'forms.errors.string.max';
    }

    return isSignature(signature) ? undefined : 'signAndVerify.signature.invalid';
};

type SignVerifyVerifyFormProps<TAddress extends string, TSignature extends string> = {
    // The network's checks turn the typed strings into its own address and signature types.
    isAddress: (value: string) => value is TAddress;
    isSignature: (value: string) => value is TSignature;
    verify: (
        params: VerifyMessageParams<TAddress, TSignature>,
    ) => Promise<Result<void, VerifyError>>;
    children: ReactNode;
};

export const SignVerifyVerifyForm = <TAddress extends string, TSignature extends string>({
    isAddress,
    isSignature,
    verify,
    children,
}: SignVerifyVerifyFormProps<TAddress, TSignature>) => {
    const { page, setOutcome } = use(SignVerifyContext) ?? throwError('Missing SignVerify');

    if (page !== 'verify') {
        return null;
    }

    const submit = async (
        { address, message, signature }: SignVerifyValues,
        device: TrezorDevice | undefined,
    ) => {
        // Already reported by getVerifyErrors before submitting; this only narrows the types.
        if (!isAddress(address) || !isSignature(signature)) {
            return {};
        }

        const result = await verify({ device, address, message, signature, hex: false });

        if (result.success) {
            setOutcome(page, 'verified');

            return {};
        }

        switch (result.error.type) {
            // Rejecting the prompt on the device says nothing about the signature.
            case 'DeviceCancelled':
                break;
            case 'DeviceError':
            case 'DeviceNotConnectedError':
            case 'SignVerifyNotSupported':
                setOutcome(page, 'failed');
                break;
            default:
                exhaustive(result.error);
        }

        return {};
    };

    const getVerifyErrors = (values: SignVerifyValues): SignVerifyErrors => ({
        address: getAddressError(values.address, isAddress),
        ...getMessageErrors(values),
        signature: getSignatureError(values.signature, isSignature),
    });

    return (
        <SignVerifyForm defaultValues={EMPTY_VALUES} getErrors={getVerifyErrors} submit={submit}>
            {children}
        </SignVerifyForm>
    );
};
