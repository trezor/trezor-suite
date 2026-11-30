import { type MouseEvent, useMemo } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { zodResolver } from '@hookform/resolvers/zod';

import { useDevice } from '@suite/device';
import { Translation, type TranslationKey } from '@suite/intl';
import { type AddressValidator, injectAddressValidator } from '@suite-common/networks';
import {
    MAX_LENGTH_MESSAGE,
    type SignAddressGroup,
    type SignAddressesRootState,
    injectSignVerify,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
import { type Network, type NetworkSymbol } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { Button, Card, Column } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { getStakingPath } from '@trezor/network-cardano-suite-common';
import { type SignatureFormat } from '@trezor/network-module-suite-common-types';
import { exhaustive } from '@trezor/type-utils';
import { isHex } from '@trezor/utils';
import { z } from '@trezor/zod';

import { SignVerifyAddressInput } from './SignVerifyAddressInput';
import { SignVerifyAddressSelect } from './SignVerifyAddressSelect';
import { SignVerifyFormat } from './SignVerifyFormat';
import { SignVerifyMessage } from './SignVerifyMessage';
import { SignVerifyPublicKey } from './SignVerifyPublicKey';
import { SignVerifySignature } from './SignVerifySignature';
import { SignVerifyTabs } from './SignVerifyTabs';
import { EMPTY_VALUES, type SignVerifyValues, VERIFICATION_FAILED } from './SignVerifyValues';
import { type SignVerifyOutcome, type SignVerifyPage } from './types';

type OutcomeParams = {
    isSignPage: boolean;
    isCompleted: boolean;
    hasFailedVerification: boolean;
};

const getOutcome = ({
    isSignPage,
    isCompleted,
    hasFailedVerification,
}: OutcomeParams): SignVerifyOutcome => {
    if (isCompleted) {
        return isSignPage ? 'signed' : 'verified';
    }

    return hasFailedVerification ? 'failed' : 'idle';
};

type SignVerifySchemaParams = {
    addressValidator: AddressValidator;
    isSignPage: boolean;
    symbol: NetworkSymbol;
};

const REQUIRED: TranslationKey = 'TR_REQUIRED_FIELD';

const requiredString = z.string().min(1, REQUIRED);

// TODO: Hack: repeats every network's signature formats, like the shared SignatureFormat does.
// Remove as https://github.com/trezor/trezor-suite/issues/32472 progresses.
const SIGNATURE_FORMATS: { [Format in SignatureFormat]: Format } = {
    trezor: 'trezor',
    electrum: 'electrum',
    raw: 'raw',
    cose: 'cose',
};

const createSignVerifySchema = ({
    addressValidator,
    isSignPage,
    symbol,
}: SignVerifySchemaParams): z.ZodType<SignVerifyValues, SignVerifyValues> =>
    z
        .object({
            message: z
                .string()
                .max(MAX_LENGTH_MESSAGE, 'TR_TOO_LONG' satisfies TranslationKey)
                .min(1, REQUIRED),
            address: z
                .string()
                .refine(
                    value => addressValidator.isAddressValid(symbol, value),
                    'TR_ADD_TOKEN_ADDRESS_NOT_VALID' satisfies TranslationKey,
                ),
            path: isSignPage ? requiredString : z.string(),
            signature: isSignPage ? z.string() : requiredString,
            hex: z.boolean(),
            // Empty when the network offers no format choice.
            format: z.enum(SIGNATURE_FORMATS).or(z.literal('')),
            pubKey: z.string(),
        })
        .refine(
            ({ message, hex }) =>
                !hex || message === '' || isHex(message, { prefix: 'optional', allowEmpty: false }),
            {
                message: 'DATA_NOT_VALID_HEX' satisfies TranslationKey,
                path: ['message'],
                // The hex check needs the Hex switch next to the message, so it must not wait
                // for the other fields.
                when: () => true,
            },
        );

const FORMAT_LABELS: Record<SignatureFormat, TranslationKey> = {
    trezor: 'TR_BIP_SIG_FORMAT',
    electrum: 'TR_COMPATIBILITY_SIG_FORMAT',
    raw: 'TR_PUBLIC_KEY_RAW',
    cose: 'TR_PUBLIC_KEY_COSE',
};

const getAccountAddressGroups = (
    account: Account,
    signAddressGroups: SignAddressGroup[],
): SignAddressGroup[] => {
    switch (account.networkType) {
        // Ethereum signs with the account itself, it has no address list.
        case 'ethereum':
            return [{ addresses: [{ address: account.descriptor, path: account.path }] }];
        case 'cardano':
            return [
                {
                    category: 'stake',
                    addresses: [
                        { path: getStakingPath(account), address: account.misc.staking.address },
                    ],
                },
                ...signAddressGroups,
            ];
        default:
            return signAddressGroups;
    }
};

type SignVerifyFormProps = {
    account: Account;
    network?: Network;
    page: SignVerifyPage;
    onPageChange: (page: SignVerifyPage) => void;
};

export const SignVerifyForm = ({ account, network, page, onPageChange }: SignVerifyFormProps) => {
    const { signVerify } = useServices(injectSignVerify);
    const { addressValidator } = useServices(injectAddressValidator);
    const { device, isLocked } = useDevice();
    const signAddressGroups = useSelector((state: SignAddressesRootState) =>
        selectAccountSignAddresses(state, account),
    );

    const isSignPage = page === 'sign';
    const isEthereum = account.networkType === 'ethereum';
    const formats = signVerify.getFormats(account);
    const addressGroups = getAccountAddressGroups(account, signAddressGroups);
    const defaultAddress = isSignPage && isEthereum ? addressGroups[0]?.addresses[0] : undefined;

    const schema = useMemo(
        () => createSignVerifySchema({ addressValidator, isSignPage, symbol: account.symbol }),
        [addressValidator, isSignPage, account.symbol],
    );

    const form = useForm<SignVerifyValues>({
        mode: 'onBlur',
        reValidateMode: 'onChange',
        resolver: zodResolver(schema),
        defaultValues: {
            ...EMPTY_VALUES,
            path: defaultAddress?.path ?? '',
            address: defaultAddress?.address ?? '',
            format: signVerify.getDefaultFormat(account) ?? '',
        },
    });

    const { isSubmitSuccessful, isSubmitting, errors } = form.formState;

    // The same <button> becomes the submit button during the Clear click, so the click has to be
    // cancelled, otherwise the browser submits the cleared form.
    const clear = (event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        form.reset();
    };

    // A failed verification comes with no Clear button, editing the values is the way out. The
    // form's change event covers the text fields; the Hex switch in SignVerifyMessage clears it
    // itself.
    const leaveFailedVerification = () => form.clearErrors('root');

    const onSubmit = async ({
        address,
        path,
        message,
        signature,
        hex,
        format,
    }: SignVerifyValues) => {
        if (isSignPage) {
            const result = await signVerify.sign({
                device,
                account,
                path,
                message,
                hex,
                format: formats.find(value => value === format),
            });

            if (!result.success) {
                // The root error keeps the cancelled or failed signing from counting as a
                // successful submit.
                form.setError('root', { type: result.error.type });

                return;
            }

            form.setValue('signature', result.payload.signature);
            form.setValue('pubKey', result.payload.pubKey ?? '');

            return;
        }

        const result = await signVerify.verify({
            device,
            account,
            address,
            message,
            signature,
            hex,
        });

        if (result.success) {
            return;
        }

        switch (result.error.type) {
            // Cancelling on the device leaves the form exactly as it was, the way a cancelled
            // signing does: nothing was verified, and nothing failed to verify either. The root
            // error only keeps the submit from counting as successful.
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
        <FormProvider {...form}>
            <Card>
                <SignVerifyTabs
                    page={page}
                    canVerify={signVerify.isVerifySupported(account)}
                    outcome={getOutcome({
                        isSignPage,
                        isCompleted: isSubmitSuccessful,
                        hasFailedVerification: errors.root?.type === VERIFICATION_FAILED,
                    })}
                    onPageChange={onPageChange}
                />
                <form onSubmit={form.handleSubmit(onSubmit)} onChange={leaveFailedVerification}>
                    <Column gap={16} margin={{ bottom: 32 }}>
                        {isSignPage && formats.length > 1 && (
                            <SignVerifyFormat
                                options={formats.map(value => ({
                                    value,
                                    label: <Translation id={FORMAT_LABELS[value]} />,
                                }))}
                                tooltip={
                                    formats.includes('electrum') ? (
                                        <Translation
                                            id="TR_FORMAT_TOOLTIP"
                                            values={{
                                                FormatDescription: chunks => <p>{chunks}</p>,
                                                span: chunks => <strong>{chunks}</strong>,
                                            }}
                                        />
                                    ) : undefined
                                }
                            />
                        )}
                        {isSignPage ? (
                            <SignVerifyAddressSelect
                                addressGroups={addressGroups}
                                isFixed={isEthereum}
                            />
                        ) : (
                            <SignVerifyAddressInput />
                        )}
                        <SignVerifyMessage />
                        <SignVerifySignature page={page} />
                        {isSignPage && network?.networkType === 'cardano' && (
                            <SignVerifyPublicKey />
                        )}
                    </Column>
                    {isSubmitSuccessful ? (
                        <Button
                            type="button"
                            intent="neutral"
                            priority="secondary"
                            onClick={clear}
                            data-testid="@sign-verify/clear"
                            minWidth={200}
                        >
                            <Translation id="TR_CLEAR" />
                        </Button>
                    ) : (
                        <Button
                            type="submit"
                            intent="brand"
                            isDisabled={isLocked()}
                            isLoading={isSubmitting}
                            data-testid="@sign-verify/submit"
                            minWidth={200}
                        >
                            <Translation id={isSignPage ? 'TR_SIGN' : 'TR_VERIFY'} />
                        </Button>
                    )}
                </form>
            </Card>
        </FormProvider>
    );
};
