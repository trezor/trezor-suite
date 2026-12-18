import { type ReactNode } from 'react';

import { useFormatters } from '@suite-common/formatters';
import {
    type SignAddressCategory,
    type SignAddressGroup,
    type SignVerifyFieldProps,
} from '@suite-common/sign-verify';
import { Badge, type BadgeIntent, InputWrapper, Select } from '@suite-native/atoms';
import { Translation, type TxKeyPath, useTranslate } from '@suite-native/intl';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';

const CATEGORY_BADGES: Record<
    Exclude<SignAddressCategory, 'used'>,
    { label: TxKeyPath; intent: BadgeIntent }
> = {
    fresh: { label: 'signAndVerify.address.badges.fresh', intent: 'brand' },
    change: { label: 'signAndVerify.address.badges.change', intent: 'neutral' },
    stake: { label: 'signAndVerify.address.badges.stake', intent: 'info' },
};

// The picked path, empty until an address is picked.
type SignVerifyAddressSelectProps = SignVerifyFieldProps<string> & {
    error?: ReactNode;
    addressGroups: SignAddressGroup[];
    isCompleted: boolean;
};

export const defaultAddressSelectErrorRenderers = {
    Path: () => <Translation id="forms.errors.mixed.required" />,
};

export const SignVerifyAddressSelect = ({
    value,
    onChange,
    error,
    addressGroups,
    isCompleted,
}: SignVerifyAddressSelectProps) => {
    const { translate } = useTranslate();
    const { AddressFormatter } = useFormatters();

    const addresses = addressGroups.flatMap(group => group.addresses);
    const selectedAddress = addresses.find(({ path }) => path === value)?.address;
    const options = addressGroups.flatMap(({ category, addresses: groupAddresses }) =>
        groupAddresses.map(({ path, address }) => ({
            value: path,
            label: AddressFormatter.format(address, { format: 'long' }),
            badge:
                category && category !== 'used' ? (
                    <Badge
                        label={translate(CATEGORY_BADGES[category].label)}
                        intent={CATEGORY_BADGES[category].intent}
                    />
                ) : undefined,
        })),
    );
    // A single address that is already selected is the only one the account can sign with.
    const isSelectable = addresses.length > 1 || value === '';
    const title = <Translation id="signAndVerify.address.label" />;

    return (
        <InputWrapper label={title} error={error}>
            <Select
                title={title}
                items={options}
                value={value === '' ? null : value}
                onSelectItem={onChange}
                rightIcon={
                    isCompleted &&
                    selectedAddress && <SignVerifyCopyButton value={selectedAddress} />
                }
                isReadOnly={!isSelectable || isCompleted}
                hasError={error !== undefined}
            />
        </InputWrapper>
    );
};
