import { useStore } from '@tanstack/react-form';

import { Address } from '@suite/address';
import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import {
    type SignAddress,
    type SignAddressCategory,
    type SignAddressGroup,
} from '@suite-common/sign-verify';
import { Box, Row, Select, Text } from '@trezor/components';

import { HiddenDropdownIndicator } from './HiddenDropdownIndicator';
import { SignVerifySubmittedAddress } from './SignVerifySubmittedAddress';
import { WrappingSingleValue } from './WrappingSingleValue';
import { useFieldContext, useFormContext } from './signVerifyFormContexts';
import { getFieldError, selectIsCompleted } from './signVerifyFormState';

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

type AddressOption = {
    label: string;
    value: string;
};

const toOption = ({ address, path }: SignAddress): AddressOption => ({
    label: address,
    value: path,
});

// A group shares the derivation level of its addresses, as in `m/1/i` for change.
const getPathPattern = (addresses: SignAddress[]) => `m/${addresses[0]?.path.split('/').at(-2)}/i`;

type SignVerifyAddressSelectProps = {
    addressGroups: SignAddressGroup[];
    isFixed?: boolean;
};

/** Picks the path to sign with, empty until an address is picked. */
export const SignVerifyAddressSelect = ({
    addressGroups,
    isFixed = false,
}: SignVerifyAddressSelectProps) => {
    const field = useFieldContext<string>();
    const form = useFormContext();
    const isCompleted = useStore(form.store, selectIsCompleted);

    const { translationString } = useTranslation();

    const addresses = addressGroups.flatMap(group => group.addresses);
    const selectedAddress = addresses.find(({ path }) => path === field.state.value);

    if (isCompleted) {
        return <SignVerifySubmittedAddress address={selectedAddress?.address ?? ''} />;
    }

    const error = getFieldError(field.state.meta);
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
            onChange={(option: AddressOption | null) => field.handleChange(option?.value ?? '')}
            onBlur={field.handleBlur}
            formatOptionLabel={(option: AddressOption) => (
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
            bottomText={error ? <Translation id={error} /> : null}
            data-testid="@sign-verify/sign-address"
        />
    );
};
