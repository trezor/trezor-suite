import { useFormContext, useWatch } from 'react-hook-form';

import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { MAX_LENGTH_SIGNATURE } from '@suite-common/sign-verify';
import { Input } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';
import { type SignVerifyValues, VERIFICATION_FAILED } from './SignVerifyValues';
import { type SignVerifyPage } from './types';

type SignVerifySignatureProps = {
    page: SignVerifyPage;
};

export const SignVerifySignature = ({ page }: SignVerifySignatureProps) => {
    const {
        register,
        control,
        formState: { errors, isSubmitSuccessful },
    } = useFormContext<SignVerifyValues>();
    const signature = useWatch({ control, name: 'signature' });

    const { translationString } = useTranslation();

    const { ref, ...signatureField } = register('signature');
    const error = errors.signature?.message as TranslationKey | undefined;
    const isSignPage = page === 'sign';

    return (
        <Input
            label={translationString('TR_SIGNATURE')}
            maxLength={MAX_LENGTH_SIGNATURE}
            type="text"
            innerRef={ref}
            {...signatureField}
            readOnly={isSignPage || isSubmitSuccessful}
            isDisabled={isSignPage && signature === ''}
            placeholder={
                isSignPage ? translationString('TR_SIGNATURE_AFTER_SIGNING_PLACEHOLDER') : undefined
            }
            hasError={error !== undefined || errors.root?.type === VERIFICATION_FAILED}
            bottomText={error ? <Translation id={error} /> : null}
            rightContent={
                isSubmitSuccessful ? (
                    <SignVerifyCopyButton
                        value={signature}
                        data-testid="@sign-verify/copy-signature"
                    />
                ) : undefined
            }
            data-testid="@sign-verify/signature"
        />
    );
};
