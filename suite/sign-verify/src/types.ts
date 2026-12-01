export type SignVerifyPage = 'sign' | 'verify';

export type SignVerifyOutcome = 'idle' | 'signed' | 'verified' | 'failed';

/** A field's value, change and validation, wired by each network to its own form. */
export type SignVerifyFieldProps<TValue> = {
    value: TValue;
    onChange: (value: TValue) => void;
    onBlur: () => void;
    error?: string;
};
