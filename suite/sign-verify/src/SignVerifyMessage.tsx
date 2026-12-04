import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import {
    MAX_LENGTH_MESSAGE,
    type SignVerifyFieldProps,
    type SignVerifyMessageValue,
} from '@suite-common/sign-verify';
import { Switch, Textarea } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';

type SignVerifyMessageProps = SignVerifyFieldProps<SignVerifyMessageValue> & {
    error?: ReactNode;
    isCompleted: boolean;
    hasFailedVerification?: boolean;
};

export const defaultMessageErrorRenderers = {
    MessageRequired: () => <Translation id="TR_REQUIRED_FIELD" />,
    MessageTooLong: () => <Translation id="TR_TOO_LONG" />,
    MessageNotHex: () => <Translation id="DATA_NOT_VALID_HEX" />,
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
        bottomText={error}
        rows={4}
        data-testid="@sign-verify/message"
    />
);
