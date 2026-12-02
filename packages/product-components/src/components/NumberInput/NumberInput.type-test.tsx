import { type Control, type UseControllerProps } from 'react-hook-form';

import { NumberInput, type NumberInputProps } from './NumberInput';

type AmountForm = {
    amount: string;
    fiat?: string;
    isMax: boolean;
};

type BuyForm = { cryptoInput?: string; paymentMethod: string };
type SellForm = { cryptoInput?: string; isBankAccountVerified: boolean };

declare const amountControl: Control<AmountForm>;
declare const tradingControl: Control<BuyForm | SellForm>;
declare const rulesOfNoParticularForm: UseControllerProps['rules'];

const validateString = (value: string) => (value === '' ? 'required' : undefined);
const validateOptionalString = (value?: string) => (value === '' ? 'required' : undefined);
const validateNumber = (value: number) => (value === 0 ? 'required' : undefined);

const _stringValidatorOnAnyField = (
    <NumberInput
        name="fiat"
        control={amountControl}
        locale="en-US"
        rules={{ validate: { required: validateString } }}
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

const _formTypeComesFromControl = (
    <NumberInput
        name="cryptoInput"
        control={tradingControl}
        locale="en-US"
        rules={rulesOfNoParticularForm}
    />
);

const _propsWithoutFieldName: NumberInputProps<AmountForm> = {
    name: 'fiat',
    control: amountControl,
    locale: 'en-US',
    rules: { validate: { required: validateString } },
};

const _namedField = (
    <NumberInput<AmountForm, 'amount'>
        name="amount"
        control={amountControl}
        locale="en-US"
        rules={{ validate: { required: validateString } }}
    />
);

const _namedFieldOtherName = (
    <NumberInput<AmountForm, 'amount'>
        // @ts-expect-error A named field accepts only its own name.
        name="fiat"
        control={amountControl}
        locale="en-US"
    />
);

const _namedFieldWrongValueType = (
    <NumberInput<AmountForm, 'amount'>
        name="amount"
        control={amountControl}
        locale="en-US"
        // @ts-expect-error The validator of a named field must take that field's value.
        rules={{ validate: validateNumber }}
    />
);

const _namedOptionalField = (
    <NumberInput<AmountForm, 'fiat'>
        name="fiat"
        control={amountControl}
        locale="en-US"
        rules={{ validate: validateOptionalString }}
    />
);

const _namedOptionalFieldRequiredValue = (
    <NumberInput<AmountForm, 'fiat'>
        name="fiat"
        control={amountControl}
        locale="en-US"
        // @ts-expect-error The validator of an optional field must accept a missing value.
        rules={{ validate: validateString }}
    />
);

void _stringValidatorOnAnyField;
void _unknownField;
void _changeHandler;
void _formTypeComesFromControl;
void _propsWithoutFieldName;
void _namedField;
void _namedFieldOtherName;
void _namedFieldWrongValueType;
void _namedOptionalField;
void _namedOptionalFieldRequiredValue;
