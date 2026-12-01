import { Translation, isTranslationKey } from '@suite/intl';

type SignVerifyFieldErrorProps = {
    error: string | undefined;
};

// The schemas report translation keys as their messages.
export const SignVerifyFieldError = ({ error }: SignVerifyFieldErrorProps) =>
    error !== undefined && isTranslationKey(error) ? <Translation id={error} /> : null;
