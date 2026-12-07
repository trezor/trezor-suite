import { type Control } from 'react-hook-form';

import { NumberInputField } from './NumberInputField';

type TokenAmount = string & { readonly brand: 'TokenAmount' };

type AmountForm = {
    amount: string;
    fiat?: string;
    tokenAmount: TokenAmount;
    isMax: boolean;
    decimals: number;
    outputs: { amount: string; isHidden: boolean }[];
};

type BuyForm = { cryptoInput?: string; paymentMethod: string };
type SellForm = { cryptoInput?: string; isBankAccountVerified: boolean };

declare const amountControl: Control<AmountForm>;
declare const tradingControl: Control<BuyForm | SellForm>;

const _stringField = <NumberInputField name="amount" control={amountControl} locale="en-US" />;

const _optionalStringField = (
    <NumberInputField name="fiat" control={amountControl} locale="en-US" />
);

const _nestedStringField = (
    <NumberInputField name="outputs.0.amount" control={amountControl} locale="en-US" />
);

const _fieldSharedByFormsOfUnion = (
    <NumberInputField name="cryptoInput" control={tradingControl} locale="en-US" />
);

const _typedFieldReportsItsOwnType = (
    <NumberInputField
        name="tokenAmount"
        control={amountControl}
        locale="en-US"
        onChange={value => {
            const tokenAmount: TokenAmount = value;
            void tokenAmount;
        }}
    />
);

const _unknownField = (
    <NumberInputField
        // @ts-expect-error The name must be a field of the form.
        name="total"
        control={amountControl}
        locale="en-US"
    />
);

const _fieldOfOtherForm = (
    <NumberInputField
        // @ts-expect-error The name must be a field of the form the control belongs to.
        name="amount"
        control={tradingControl}
        locale="en-US"
    />
);

const _booleanField = (
    <NumberInputField
        // @ts-expect-error The input writes text, which a boolean field cannot hold.
        name="isMax"
        control={amountControl}
        locale="en-US"
    />
);

const _numberField = (
    <NumberInputField
        // @ts-expect-error The input writes text, which a number field cannot hold.
        name="decimals"
        control={amountControl}
        locale="en-US"
    />
);

const _nestedBooleanField = (
    <NumberInputField
        // @ts-expect-error A nested field must hold text as well.
        name="outputs.0.isHidden"
        control={amountControl}
        locale="en-US"
    />
);

const _rules = (
    <NumberInputField
        name="amount"
        control={amountControl}
        locale="en-US"
        // @ts-expect-error The form validates the field, the input takes no rules.
        rules={{ required: true }}
    />
);

void _stringField;
void _optionalStringField;
void _nestedStringField;
void _fieldSharedByFormsOfUnion;
void _typedFieldReportsItsOwnType;
void _unknownField;
void _fieldOfOtherForm;
void _booleanField;
void _numberField;
void _nestedBooleanField;
void _rules;
