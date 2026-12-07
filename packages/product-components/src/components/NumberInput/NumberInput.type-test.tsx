import { type Control } from 'react-hook-form';

import { NumberInput } from './NumberInput';

type AmountForm = {
    amount: string;
    fiat?: string;
    isMax: boolean;
    setMaxOutputId?: number;
};

type OtherForm = { address: string };

declare const control: Control<AmountForm>;

const validateAmount = (value: string) => (value ? undefined : 'Amount is required');
const validateOptionalAmount = (value?: string) => (value ? undefined : 'Amount is required');
const validateWithForm = (value: string, formValues: AmountForm) =>
    formValues.setMaxOutputId === undefined && !value ? 'Amount is required' : undefined;
const validateNumber = (value: number) => (value > 0 ? undefined : 'Amount is too low');
const validateWithOtherForm = (_value: string, formValues: OtherForm) =>
    formValues.address ? undefined : 'Address is required';

const _rulesOfTheField = (
    <NumberInput
        name="amount"
        control={control}
        locale="en-US"
        rules={{ validate: { amount: validateAmount, form: validateWithForm } }}
    />
);

const _rulesOfAnOptionalField = (
    <NumberInput
        name="fiat"
        control={control}
        locale="en-US"
        rules={{ validate: validateOptionalAmount }}
    />
);

// With the form alone, the rules are checked against every text field of the form.
const _rulesWithoutFieldName = (
    <NumberInput<AmountForm>
        name="amount"
        control={control}
        locale="en-US"
        rules={{ validate: validateOptionalAmount }}
    />
);

const _ruleOfAnotherValueType = (
    <NumberInput
        name="amount"
        control={control}
        locale="en-US"
        // @ts-expect-error The field holds text, so a rule for a number cannot check it.
        rules={{ validate: validateNumber }}
    />
);

const _ruleThatSkipsTheEmptyValue = (
    <NumberInput
        name="fiat"
        control={control}
        locale="en-US"
        // @ts-expect-error An optional field is validated while empty, which the rule must accept.
        rules={{ validate: validateAmount }}
    />
);

const _ruleOfAnotherForm = (
    <NumberInput
        name="amount"
        control={control}
        locale="en-US"
        // @ts-expect-error The rule reads the values of a form the field is not part of.
        rules={{ validate: validateWithOtherForm }}
    />
);

const _booleanField = (
    <NumberInput
        // @ts-expect-error The input writes text, which a boolean field cannot hold.
        name="isMax"
        control={control}
        locale="en-US"
    />
);

void _rulesOfTheField;
void _rulesOfAnOptionalField;
void _rulesWithoutFieldName;
void _ruleOfAnotherValueType;
void _ruleThatSkipsTheEmptyValue;
void _ruleOfAnotherForm;
void _booleanField;
