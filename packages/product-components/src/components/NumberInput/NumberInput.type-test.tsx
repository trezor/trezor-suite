import { type Control } from 'react-hook-form';

import { NumberInput, type NumberInputProps } from './NumberInput';

type TokenAddress = string & { readonly brand: 'TokenAddress' };

type AmountForm = {
    amount: string;
    fiat?: string;
    isMax: boolean;
    decimals: number;
    feeLevel: 'low' | 'high';
    contract: TokenAddress;
    outputs: { amount: string; isHidden: boolean }[];
};

type BuyForm = { cryptoInput?: string; paymentMethod: string };
type SellForm = { cryptoInput?: string; isBankAccountVerified: boolean };

declare const amountControl: Control<AmountForm>;
declare const tradingControl: Control<BuyForm | SellForm>;

const validateString = (value: string) => (value === '' ? 'required' : undefined);
const validateOptionalString = (value?: string) => (value === '' ? 'required' : undefined);
const validateNumber = (value: number) => (value === 0 ? 'required' : undefined);
const validateAgainstMax = (value: string, formValues: AmountForm) =>
    formValues.isMax && value === '' ? 'required' : undefined;
const validateAgainstOtherForm = (value: string, formValues: BuyForm) =>
    formValues.paymentMethod === '' && value === '' ? 'required' : undefined;

const _stringField = (
    <NumberInput
        name="amount"
        control={amountControl}
        locale="en-US"
        rules={{ validate: { required: validateString, max: validateAgainstMax } }}
    />
);

const _unknownField = (
    <NumberInput
        // @ts-expect-error The name must be a field of the form.
        name="total"
        control={amountControl}
        locale="en-US"
    />
);

const _fieldOfOtherForm = (
    <NumberInput
        // @ts-expect-error The name must be a field of the form the control belongs to.
        name="amount"
        control={tradingControl}
        locale="en-US"
    />
);

const _nestedStringField = (
    <NumberInput name="outputs.0.amount" control={amountControl} locale="en-US" />
);

const _booleanField = (
    <NumberInput
        // @ts-expect-error The input writes a string, which a boolean field cannot hold.
        name="isMax"
        control={amountControl}
        locale="en-US"
    />
);

const _numberField = (
    <NumberInput
        // @ts-expect-error The input writes a string, which a number field cannot hold.
        name="decimals"
        control={amountControl}
        locale="en-US"
    />
);

const _stringConstantsField = (
    <NumberInput
        // @ts-expect-error The input writes any string, not only the constants of the field.
        name="feeLevel"
        control={amountControl}
        locale="en-US"
    />
);

const _brandedStringField = (
    <NumberInput
        // @ts-expect-error The input writes a plain string, which is not the field's brand.
        name="contract"
        control={amountControl}
        locale="en-US"
    />
);

const _nestedBooleanField = (
    <NumberInput
        // @ts-expect-error A nested field must hold a string as well.
        name="outputs.0.isHidden"
        control={amountControl}
        locale="en-US"
    />
);

const _wrongValueType = (
    <NumberInput
        name="amount"
        control={amountControl}
        locale="en-US"
        // @ts-expect-error The validator must take the value of the named field.
        rules={{ validate: validateNumber }}
    />
);

const _otherFormValues = (
    <NumberInput
        name="amount"
        control={amountControl}
        locale="en-US"
        // @ts-expect-error The validator must read the values of the same form.
        rules={{ validate: validateAgainstOtherForm }}
    />
);

const _optionalField = (
    <NumberInput
        name="fiat"
        control={amountControl}
        locale="en-US"
        rules={{ validate: validateOptionalString }}
    />
);

const _optionalFieldRequiredValue = (
    <NumberInput
        name="fiat"
        control={amountControl}
        locale="en-US"
        // @ts-expect-error The validator of an optional field must accept a missing value.
        rules={{ validate: validateString }}
    />
);

const _changeHandler = (
    <NumberInput
        name="amount"
        control={amountControl}
        locale="en-US"
        onChange={value => {
            const text: string = value;
            void text;
        }}
    />
);

const _changeHandlerOfNumber = (
    <NumberInput
        name="amount"
        control={amountControl}
        locale="en-US"
        // @ts-expect-error The input reports the amount as a string.
        onChange={(value: number) => void value}
    />
);

const _changeHandlerOfNamedField = (
    <NumberInput<AmountForm, 'amount'>
        name="amount"
        control={amountControl}
        locale="en-US"
        onChange={value => {
            const text: string = value;
            void text;
        }}
    />
);

const _changeHandlerOfNumberOnNamedField = (
    <NumberInput<AmountForm, 'amount'>
        name="amount"
        control={amountControl}
        locale="en-US"
        // @ts-expect-error Naming the field does not change what the input reports.
        onChange={(value: number) => void value}
    />
);

const _unionForm = (
    <NumberInput
        name="cryptoInput"
        control={tradingControl}
        locale="en-US"
        rules={{ validate: { required: validateOptionalString } }}
    />
);

const _propsOfNamedField: NumberInputProps<AmountForm, 'amount'> = {
    name: 'amount',
    control: amountControl,
    locale: 'en-US',
    rules: { validate: validateString },
};

const _propsWithChangeHandlerOfNumber: NumberInputProps<AmountForm, 'amount'> = {
    name: 'amount',
    control: amountControl,
    locale: 'en-US',
    // @ts-expect-error The props declare the change handler as taking a string.
    onChange: (value: number) => void value,
};

const _propsOfOtherField: NumberInputProps<AmountForm, 'amount'> = {
    // @ts-expect-error The props of a named field accept only its own name.
    name: 'fiat',
    control: amountControl,
    locale: 'en-US',
};

void _stringField;
void _unknownField;
void _fieldOfOtherForm;
void _nestedStringField;
void _booleanField;
void _numberField;
void _stringConstantsField;
void _brandedStringField;
void _nestedBooleanField;
void _wrongValueType;
void _otherFormValues;
void _optionalField;
void _optionalFieldRequiredValue;
void _changeHandler;
void _changeHandlerOfNumber;
void _changeHandlerOfNamedField;
void _changeHandlerOfNumberOnNamedField;
void _unionForm;
void _propsOfNamedField;
void _propsWithChangeHandlerOfNumber;
void _propsOfOtherField;
