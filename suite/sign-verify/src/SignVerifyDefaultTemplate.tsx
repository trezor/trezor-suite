import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSelector } from 'react-redux';

import { zodResolver } from '@hookform/resolvers/zod';

import { Translation, type TranslationKey } from '@suite/intl';
import { injectAddressValidator } from '@suite-common/networks';
import {
    type SignAddressGroup,
    type SignAddressesRootState,
    injectSignVerify,
    selectAccountSignAddresses,
} from '@suite-common/sign-verify';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { getStakingPath } from '@trezor/network-cardano-suite-common';
import { type SignatureFormat } from '@trezor/network-module-suite-common-types';

import { SignVerifyAddressInput } from './SignVerifyAddressInput';
import { SignVerifyAddressSelect } from './SignVerifyAddressSelect';
import { SignVerifyFormat } from './SignVerifyFormat';
import { SignVerifyMessage } from './SignVerifyMessage';
import { SignVerifyPublicKey } from './SignVerifyPublicKey';
import { SignVerifySignForm } from './SignVerifySignForm';
import { SignVerifySignature } from './SignVerifySignature';
import { EMPTY_VALUES, type SignVerifyValues } from './SignVerifyValues';
import { SignVerifyVerifyForm } from './SignVerifyVerifyForm';
import { createVerifySchema, signSchema } from './signVerifySchemas';
import { type SignVerifyPage } from './types';

// TODO: Hack: the app picks each network's Sign & Verify parts itself instead of the network
// module providing its own component. Remove as https://github.com/trezor/trezor-suite/issues/32472
// progresses.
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

type SignVerifyDefaultTemplateProps = {
    account: Account;
};

export const SignVerifyDefaultTemplate = ({ account }: SignVerifyDefaultTemplateProps) => {
    const { signVerify } = useServices(injectSignVerify);
    const { addressValidator } = useServices(injectAddressValidator);
    const [page, setPage] = useState<SignVerifyPage>('sign');
    const signAddressGroups = useSelector((state: SignAddressesRootState) =>
        selectAccountSignAddresses(state, account),
    );

    const formats = signVerify.getFormats(account);
    const isVerifySupported = signVerify.isVerifySupported(account);
    const addressGroups = getAccountAddressGroups(account, signAddressGroups);
    const defaultAddress =
        account.networkType === 'ethereum' ? addressGroups[0]?.addresses[0] : undefined;

    const signForm = useForm<SignVerifyValues>({
        mode: 'onBlur',
        reValidateMode: 'onChange',
        resolver: zodResolver(signSchema),
        defaultValues: {
            ...EMPTY_VALUES,
            path: defaultAddress?.path ?? '',
            address: defaultAddress?.address ?? '',
            format: signVerify.getDefaultFormat(account) ?? '',
        },
    });
    const verifyForm = useForm<SignVerifyValues>({
        mode: 'onBlur',
        reValidateMode: 'onChange',
        resolver: zodResolver(
            createVerifySchema(address => addressValidator.isAddressValid(account.symbol, address)),
        ),
        defaultValues: EMPTY_VALUES,
    });

    if (page === 'verify') {
        return (
            <SignVerifyVerifyForm
                form={verifyForm}
                verify={({ device, address, message, signature, hex }) =>
                    signVerify.verify({ device, account, address, message, signature, hex })
                }
                onPageChange={setPage}
            >
                <SignVerifyAddressInput />
                <SignVerifyMessage />
                <SignVerifySignature page="verify" />
            </SignVerifyVerifyForm>
        );
    }

    return (
        <SignVerifySignForm
            form={signForm}
            sign={({ device, path, message, hex, format }) =>
                signVerify.sign({
                    device,
                    account,
                    path,
                    message,
                    hex,
                    format: formats.find(value => value === format),
                })
            }
            onPageChange={isVerifySupported ? setPage : undefined}
        >
            {formats.length > 1 && (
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
            <SignVerifyAddressSelect
                addressGroups={addressGroups}
                isFixed={account.networkType === 'ethereum'}
            />
            <SignVerifyMessage />
            <SignVerifySignature page="sign" />
            {account.networkType === 'cardano' && <SignVerifyPublicKey />}
        </SignVerifySignForm>
    );
};
