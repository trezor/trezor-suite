import {
    type Control,
    type FieldPathByValue,
    type FieldValues,
    type UseFormReturn,
    useController,
    useFormState,
} from 'react-hook-form';

import { Translation, type TranslationKey } from '@suite/intl';
import { MAX_LENGTH_MESSAGE } from '@suite-common/sign-verify';
import { Textarea } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';
import { SignVerifyHexSwitch } from './SignVerifyHexSwitch';
import { VERIFICATION_FAILED } from './signVerifyErrors';
import { type SignVerifyMessageValue } from './signVerifySchemas';

type SignVerifyMessageProps<TValues extends FieldValues> = {
    form: UseFormReturn<TValues, unknown, FieldValues>;
    // The message field holds the text and its Hex switch.
    name: FieldPathByValue<TValues, SignVerifyMessageValue>;
};

export const SignVerifyMessage = <TValues extends FieldValues>({
    form,
    name,
}: SignVerifyMessageProps<TValues>) => {
    // The names are checked against the form's values above, so the fields can be read untyped.
    const control = form.control as Control<FieldValues>;
    const {
        field: { ref, ...messageField },
        fieldState: { error: fieldError },
    } = useController({ control, name: `${name}.text` });
    const { errors, isSubmitSuccessful, isSubmitted } = useFormState({ control });

    // A typed message is checked right away, so its length and hex validity show while typing.
    const checkTypedMessage = (text: string) => {
        if (text !== '') {
            form.trigger(name);
        } else if (!isSubmitted) {
            // Deleting the message drops its error; the empty field is reported on blur or submit.
            form.clearErrors(name);
        }
    };

    const error = fieldError?.message as TranslationKey | undefined;

    return (
        <Textarea
            labelLeft={<Translation id="TR_MESSAGE" />}
            labelRight={
                isSubmitSuccessful ? (
                    <SignVerifyCopyButton
                        value={messageField.value}
                        data-testid="@sign-verify/copy-message"
                    />
                ) : (
                    <SignVerifyHexSwitch
                        control={control}
                        name={`${name}.hex`}
                        onChange={() => {
                            // The switch changes without a change event, so it leaves a failed
                            // verification itself.
                            form.clearErrors('root');
                            checkTypedMessage(messageField.value);
                        }}
                    />
                )
            }
            innerRef={ref}
            {...messageField}
            onChange={event => {
                messageField.onChange(event);
                checkTypedMessage(event.target.value);
            }}
            readOnly={isSubmitSuccessful}
            hasError={error !== undefined || errors.root?.type === VERIFICATION_FAILED}
            characterCount={
                isSubmitSuccessful
                    ? undefined
                    : { current: messageField.value.length, max: MAX_LENGTH_MESSAGE }
            }
            bottomText={error ? <Translation id={error} /> : null}
            rows={4}
            data-testid="@sign-verify/message"
        />
    );
};
