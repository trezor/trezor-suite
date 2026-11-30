import { createFormHook, formOptions, revalidateLogic } from '@tanstack/react-form';

import { SignVerifyAddressInput } from './SignVerifyAddressInput';
import { SignVerifyAddressSelect } from './SignVerifyAddressSelect';
import { SignVerifyForm, type SignVerifySubmitMeta } from './SignVerifyForm';
import { SignVerifyFormat } from './SignVerifyFormat';
import { SignVerifyMessage } from './SignVerifyMessage';
import { SignVerifyPublicKey } from './SignVerifyPublicKey';
import { SignVerifySignature } from './SignVerifySignature';
import { fieldContext, formContext } from './signVerifyFormContexts';

/** A network's form: `form.AppField` renders the fields below, `form.SignVerifyForm` the form. */
export const { useAppForm: useSignVerifyForm } = createFormHook({
    fieldContext,
    formContext,
    fieldComponents: {
        SignVerifyAddressInput,
        SignVerifyAddressSelect,
        SignVerifyFormat,
        SignVerifyMessage,
        SignVerifyPublicKey,
        SignVerifySignature,
    },
    formComponents: { SignVerifyForm },
});

const SUBMIT_META: SignVerifySubmitMeta = { device: undefined };

/** Shared by every network's form: validates on leaving a field, after a submit on each change. */
export const signVerifyFormOptions = formOptions({
    validationLogic: revalidateLogic({ mode: 'blur', modeAfterSubmission: 'change' }),
    onSubmitMeta: SUBMIT_META,
});
