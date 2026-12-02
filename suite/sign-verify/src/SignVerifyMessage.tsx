import { Translation } from '@suite/intl';
import { MAX_LENGTH_MESSAGE } from '@suite-common/sign-verify';
import { type SignVerifyFieldProps, type SignVerifyMessageValue } from '@suite-common/sign-verify';
import { Switch, Textarea } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';
import { getValidationErrorKey } from './getValidationErrorKey';

type SignVerifyMessageProps = SignVerifyFieldProps<SignVerifyMessageValue> & {
    isCompleted: boolean;
    hasFailedVerification?: boolean;
};

export const SignVerifyMessage = ({
    value,
    onChange,
    onBlur,
    error,
    isCompleted,
    hasFailedVerification = false,
}: SignVerifyMessageProps) => {
    const errorKey = getValidationErrorKey(error);

    return (
        <Textarea
            labelLeft={<Translation id="TR_MESSAGE" />}
            labelRight={
                isCompleted ? (
                    <SignVerifyCopyButton
                        value={value.text}
                        data-testid="@sign-verify/copy-message"
                    />
                ) : (
                    <Switch
                        label={<Translation id="TR_HEX_FORMAT" />}
                        labelPosition="start"
                        isChecked={value.hex}
                        onChange={hex => onChange({ ...value, hex })}
                    />
                )
            }
            value={value.text}
            onChange={event => onChange({ ...value, text: event.target.value })}
            onBlur={onBlur}
            readOnly={isCompleted}
            hasError={error !== undefined || hasFailedVerification}
            characterCount={
                isCompleted ? undefined : { current: value.text.length, max: MAX_LENGTH_MESSAGE }
            }
            bottomText={errorKey && <Translation id={errorKey} />}
            rows={4}
            data-testid="@sign-verify/message"
        />
    );
};
