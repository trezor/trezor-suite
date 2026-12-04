import { type ReactNode } from 'react';

import { Address } from '@suite/address';
import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import {
    type SignAddress,
    type SignAddressCategory,
    type SignAddressGroup,
    type SignVerifyFieldProps,
} from '@suite-common/sign-verify';
import { Box, Row, Select, Text } from '@trezor/components';

import { HiddenDropdownIndicator } from './HiddenDropdownIndicator';
import { SignVerifySubmittedAddress } from './SignVerifySubmittedAddress';
import { WrappingSingleValue } from './WrappingSingleValue';

const CATEGORY_LABELS: Record<SignAddressCategory, TranslationKey> = {
    fresh: 'TR_ADDRESSES_FRESH',
    used: 'TR_ADDRESSES_USED',
    change: 'TR_ADDRESSES_CHANGE',
    stake: 'TR_STAKING_STAKE_ADDRESS',
};

const SELECTABLE_COMPONENTS = { SingleValue: WrappingSingleValue };
const FIXED_COMPONENTS = {
    SingleValue: WrappingSingleValue,
    DropdownIndicator: HiddenDropdownIndicator,
};

const toOption = ({ address, path }: SignAddress) => ({ label: address, value: path });

// A group shares the derivation level of its addresses, as in `m/1/i` for change.
const getPathPattern = (addresses: SignAddress[]) => `m/${addresses[0]?.path.split('/').at(-2)}/i`;

// The picked path, empty until an address is picked.
type SignVerifyAddressSelectProps = SignVerifyFieldProps<string> & {
    error?: ReactNode;
    addressGroups: SignAddressGroup[];
    isFixed?: boolean;
    isCompleted: boolean;
};

export const defaultAddressSelectErrorRenderers = {
    Path: () => <Translation id="TR_REQUIRED_FIELD" />,
};

export const SignVerifyAddressSelect = ({
    value,
    onChange,
    onBlur,
    error,
    addressGroups,
    isFixed = false,
    isCompleted,
}: SignVerifyAddressSelectProps) => {
    const { translationString } = useTranslation();

    const addresses = addressGroups.flatMap(group => group.addresses);
    const selectedAddress = addresses.find(({ path }) => path === value);

    if (isCompleted) {
        return <SignVerifySubmittedAddress address={selectedAddress?.address ?? ''} />;
    }

    const options = addressGroups.map(({ category, addresses: groupAddresses }) => ({
        label: category
            ? `${translationString(CATEGORY_LABELS[category])} ${getPathPattern(groupAddresses)}`
            : '',
        options: groupAddresses.map(toOption),
    }));

    return (
        <Select
            label={<Translation id="TR_ADDRESS" />}
            value={selectedAddress ? toOption(selectedAddress) : null}
            options={options}
            onChange={option => onChange(option.value)}
            onBlur={onBlur}
            formatOptionLabel={option => (
                <Row gap={4}>
                    {!isFixed && (
                        <Box minWidth={36}>
                            <Text isDisabled>/{option.value.split('/').pop()}</Text>
                        </Box>
                    )}
                    <Address value={option.label} />
                </Row>
            )}
            isSearchable={!isFixed}
            isDisabled={isFixed}
            isMenuOpen={isFixed ? false : undefined}
            components={isFixed ? FIXED_COMPONENTS : SELECTABLE_COMPONENTS}
            hasError={error !== undefined}
            bottomText={error}
            data-testid="@sign-verify/sign-address"
        />
    );
};
