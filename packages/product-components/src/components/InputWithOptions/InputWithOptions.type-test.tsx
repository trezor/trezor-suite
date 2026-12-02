import { type Control } from 'react-hook-form';

import { InputWithOptions } from './InputWithOptions';

type StakeForm = {
    cryptoInput: string;
    fiatInput?: string;
    isMax: boolean;
};

type OtherForm = { amount: string };

declare const stakeControl: Control<StakeForm>;
declare const otherControl: Control<OtherForm>;

const validateString = (value: string) => (value === '' ? 'required' : undefined);
const validateOptionalString = (value?: string) => (value === '' ? 'required' : undefined);
const validateNumber = (value: number) => (value === 0 ? 'required' : undefined);

const _cryptoAndFiat = (
    <InputWithOptions
        options={[]}
        cryptoInputProps={{
            name: 'cryptoInput',
            control: stakeControl,
            locale: 'en-US',
            rules: { validate: validateString },
        }}
        fiatInputProps={{
            name: 'fiatInput',
            control: stakeControl,
            locale: 'en-US',
            rules: { validate: validateOptionalString },
        }}
    />
);

const _unknownCryptoField = (
    <InputWithOptions
        options={[]}
        cryptoInputProps={{
            // @ts-expect-error The crypto input must be bound to a field of the form.
            name: 'amount',
            control: stakeControl,
            locale: 'en-US',
        }}
    />
);

const _unknownFiatField = (
    <InputWithOptions
        options={[]}
        cryptoInputProps={{ name: 'cryptoInput', control: stakeControl, locale: 'en-US' }}
        fiatInputProps={{
            // @ts-expect-error The fiat input must be bound to a field of the form.
            name: 'amount',
            control: stakeControl,
            locale: 'en-US',
        }}
    />
);

const _inputsOfDifferentForms = (
    <InputWithOptions
        options={[]}
        cryptoInputProps={{ name: 'cryptoInput', control: stakeControl, locale: 'en-US' }}
        fiatInputProps={{
            name: 'fiatInput',
            // @ts-expect-error Both inputs must belong to the same form.
            control: otherControl,
            locale: 'en-US',
        }}
    />
);

const _cryptoRulesOfOtherValueType = (
    <InputWithOptions
        options={[]}
        cryptoInputProps={{
            name: 'cryptoInput',
            control: stakeControl,
            locale: 'en-US',
            // @ts-expect-error The crypto rules must take the value of the crypto field.
            rules: { validate: validateNumber },
        }}
    />
);

const _fiatRulesOfRequiredValue = (
    <InputWithOptions
        options={[]}
        cryptoInputProps={{ name: 'cryptoInput', control: stakeControl, locale: 'en-US' }}
        fiatInputProps={{
            name: 'fiatInput',
            control: stakeControl,
            locale: 'en-US',
            // @ts-expect-error The fiat rules are checked against the fiat field, which is optional.
            rules: { validate: validateString },
        }}
    />
);

const _changeHandlers = (
    <InputWithOptions
        options={[]}
        cryptoInputProps={{
            name: 'cryptoInput',
            control: stakeControl,
            locale: 'en-US',
            onChange: value => {
                const text: string = value;
                void text;
            },
        }}
        fiatInputProps={{
            name: 'fiatInput',
            control: stakeControl,
            locale: 'en-US',
            // @ts-expect-error Each input reports its amount as a string.
            onChange: (value: number) => void value,
        }}
    />
);

void _cryptoAndFiat;
void _changeHandlers;
void _unknownCryptoField;
void _unknownFiatField;
void _inputsOfDifferentForms;
void _cryptoRulesOfOtherValueType;
void _fiatRulesOfRequiredValue;
