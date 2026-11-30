import { type AnyFieldMeta, type AnyFormState } from '@tanstack/react-form';

import { type TranslationKey } from '@suite/intl';

import { VERIFICATION_FAILED } from './signVerifyErrors';

// Signed or verified: the fields turn read-only and offer copying.
export const selectIsCompleted = (state: AnyFormState): boolean => state.isSubmitSuccessful;

export const selectHasFailedVerification = (state: AnyFormState): boolean =>
    state.errorMap.onServer === VERIFICATION_FAILED;

// The form validates every field at once, so a field shows its error only once it was edited,
// left or submitted.
export const getFieldError = ({
    isTouched,
    isBlurred,
    errors,
}: AnyFieldMeta): TranslationKey | undefined =>
    isTouched || isBlurred ? errors[0]?.message : undefined;
