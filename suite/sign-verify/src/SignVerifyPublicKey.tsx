import { useTranslation } from '@suite/intl';
import { Input } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';

type SignVerifyPublicKeyProps = {
    value: string;
    isCompleted: boolean;
};

export const SignVerifyPublicKey = ({ value, isCompleted }: SignVerifyPublicKeyProps) => {
    const { translationString } = useTranslation();

    return (
        <Input
            label={translationString('TR_PUBLIC_KEY')}
            type="text"
            readOnly
            isDisabled={value === ''}
            placeholder={translationString('TR_SIGNATURE_AFTER_SIGNING_PLACEHOLDER')}
            value={value}
            rightContent={
                isCompleted ? (
                    <SignVerifyCopyButton value={value} data-testid="@sign-verify/copy-pubkey" />
                ) : undefined
            }
            data-testid="@sign-verify/pubKey"
        />
    );
};
