export type SignVerifyPage = 'sign' | 'verify';

export type SignVerifyOutcome = 'idle' | 'signed' | 'verified' | 'failed';

export type SignVerifyFieldProps<TValue> = {
    value: TValue;
    onChange: (value: TValue) => void;
    onBlur?: () => void;
    error?: string;
};
