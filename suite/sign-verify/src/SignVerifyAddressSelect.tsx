import { Address } from '@suite/address';
import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import {
    type SignAddress,
    type SignAddressCategory,
    type SignAddressGroup,
} from '@suite-common/sign-verify';
import { Box, Row, Select, Text } from '@trezor/components';

import { HiddenDropdownIndicator } from './HiddenDropdownIndicator';
import { SignVerifyFieldError } from './SignVerifyFieldError';
import { SignVerifySubmittedAddress } from './SignVerifySubmittedAddress';
import { WrappingSingleValue } from './WrappingSingleValue';
import { type SignVerifyFieldProps } from './types';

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

type AddressOption<TAddress extends string, TPath extends string> = {
    label: TAddress;
    value: TPath;
};

const toOption = <TAddress extends string, TPath extends string>({
    address,
    path,
}: SignAddress<TAddress, TPath>): AddressOption<TAddress, TPath> => ({
    label: address,
    value: path,
});

// A group shares the derivation level of its addresses, as in `m/1/i` for change.
const getPathPattern = (addresses: SignAddress<string, string>[]) =>
    `m/${addresses[0]?.path.split('/').at(-2)}/i`;

// The picked path, empty until an address is picked.
type SignVerifyAddressSelectProps<
    TAddress extends string,
    TPath extends string,
> = SignVerifyFieldProps<TPath | ''> & {
    addressGroups: SignAddressGroup<TAddress, TPath>[];
    isFixed?: boolean;
    isCompleted: boolean;
};

export const SignVerifyAddressSelect = <TAddress extends string, TPath extends string>({
    value,
    onChange,
    onBlur,
    error,
    addressGroups,
    isFixed = false,
    isCompleted,
}: SignVerifyAddressSelectProps<TAddress, TPath>) => {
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
            bottomText={<SignVerifyFieldError error={error} />}
            data-testid="@sign-verify/sign-address"
        />
    );
};
