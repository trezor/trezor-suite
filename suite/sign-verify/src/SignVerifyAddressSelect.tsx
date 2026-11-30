import {
    type Control,
    type FieldValues,
    type Path,
    type PathValue,
    type UseFormReturn,
    useController,
    useFormState,
} from 'react-hook-form';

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

// The fields the picker can write its values into: their type must accept every picked value.
type FieldPathAccepting<TValues extends FieldValues, TValue> = {
    [TName in Path<TValues>]: [TValue] extends [PathValue<TValues, TName>] ? TName : never;
}[Path<TValues>];

type SignVerifyAddressSelectProps<
    TValues extends FieldValues,
    TAddress extends string,
    TPath extends string,
> = {
    form: UseFormReturn<TValues, unknown, FieldValues>;
    // Empty until an address is picked.
    pathName: NoInfer<FieldPathAccepting<TValues, TPath | ''>>;
    addressName: NoInfer<FieldPathAccepting<TValues, TAddress | ''>>;
    addressGroups: SignAddressGroup<TAddress, TPath>[];
    isFixed?: boolean;
};

export const SignVerifyAddressSelect = <
    TValues extends FieldValues,
    TAddress extends string,
    TPath extends string,
>({
    form,
    pathName,
    addressName,
    addressGroups,
    isFixed = false,
}: SignVerifyAddressSelectProps<TValues, TAddress, TPath>) => {
    // The names are checked against the form's values above, so the fields can be read untyped.
    const control = form.control as Control<FieldValues>;
    const {
        field: pathField,
        fieldState: { error: pathError },
    } = useController({ control, name: pathName });
    const { field: addressField } = useController({ control, name: addressName });
    const { isSubmitSuccessful } = useFormState({ control });

    const { translationString } = useTranslation();

    if (isSubmitSuccessful) {
        return <SignVerifySubmittedAddress address={addressField.value} />;
    }

    const addresses = addressGroups.flatMap(group => group.addresses);
    const selectedAddress = addresses.find(({ path }) => path === pathField.value);
    const options = addressGroups.map(({ category, addresses: groupAddresses }) => ({
        label: category
            ? `${translationString(CATEGORY_LABELS[category])} ${getPathPattern(groupAddresses)}`
            : '',
        options: groupAddresses.map(toOption),
    }));

    return (
        <Select
            name={pathName}
            label={<Translation id="TR_ADDRESS" />}
            value={selectedAddress ? toOption(selectedAddress) : null}
            options={options}
            onChange={(option: AddressOption<TAddress, TPath> | null) => {
                // Before the first submit the form validates only on blur, so picking an address
                // would otherwise keep the error of the empty picker.
                form.clearErrors([pathName, addressName]);
                addressField.onChange(option?.label ?? '');
                pathField.onChange(option?.value ?? '');
            }}
            onBlur={pathField.onBlur}
            formatOptionLabel={(option: AddressOption<TAddress, TPath>) => (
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
            hasError={pathError !== undefined}
            bottomText={
                pathError?.message ? <Translation id={pathError.message as TranslationKey} /> : null
            }
            data-testid="@sign-verify/sign-address"
        />
    );
};
