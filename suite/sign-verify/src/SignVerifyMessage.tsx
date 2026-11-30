import { useStore } from '@tanstack/react-form';

import { Translation } from '@suite/intl';
import { MAX_LENGTH_MESSAGE } from '@suite-common/sign-verify';
import { Switch, Textarea } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';
import { useFieldContext, useFormContext } from './signVerifyFormContexts';
import {
    getFieldError,
    selectHasFailedVerification,
    selectIsCompleted,
} from './signVerifyFormState';
import { type SignVerifyMessageValue } from './signVerifySchemas';

export const SignVerifyMessage = () => {
    const field = useFieldContext<SignVerifyMessageValue>();
    const form = useFormContext();
    const isCompleted = useStore(form.store, selectIsCompleted);
    const hasFailedVerification = useStore(form.store, selectHasFailedVerification);

    const { value } = field.state;
    const error = getFieldError(field.state.meta);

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
                        onChange={hex => field.handleChange({ ...value, hex })}
                    />
                )
            }
            value={value.text}
            onChange={event => field.handleChange({ ...value, text: event.target.value })}
            onBlur={field.handleBlur}
            readOnly={isCompleted}
            hasError={error !== undefined || hasFailedVerification}
            characterCount={
                isCompleted ? undefined : { current: value.text.length, max: MAX_LENGTH_MESSAGE }
            }
            bottomText={error ? <Translation id={error} /> : null}
            rows={4}
            data-testid="@sign-verify/message"
        />
    );
};
