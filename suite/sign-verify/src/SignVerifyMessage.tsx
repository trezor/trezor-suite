import { Translation } from '@suite/intl';
import { MAX_LENGTH_MESSAGE } from '@suite-common/sign-verify';
import { Switch, Textarea } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';
import { SignVerifyFieldError } from './SignVerifyFieldError';
import { type SignVerifyMessageValue } from './signVerifySchemas';
import { type SignVerifyFieldProps } from './types';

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
}: SignVerifyMessageProps) => (
    <Textarea
        labelLeft={<Translation id="TR_MESSAGE" />}
        labelRight={
            isCompleted ? (
                <SignVerifyCopyButton value={value.text} data-testid="@sign-verify/copy-message" />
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
        bottomText={<SignVerifyFieldError error={error} />}
        rows={4}
        data-testid="@sign-verify/message"
    />
);
