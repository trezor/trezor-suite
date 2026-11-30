import { useFormContext, useWatch } from 'react-hook-form';

import { Translation, type TranslationKey } from '@suite/intl';
import { MAX_LENGTH_MESSAGE } from '@suite-common/sign-verify';
import { Switch, Textarea } from '@trezor/components';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';
import { type SignVerifyValues, VERIFICATION_FAILED } from './SignVerifyValues';

export const SignVerifyMessage = () => {
    const {
        register,
        control,
        setValue,
        getValues,
        clearErrors,
        trigger,
        formState: { errors, isSubmitSuccessful, isSubmitted },
    } = useFormContext<SignVerifyValues>();
    const [message, hex] = useWatch({ control, name: ['message', 'hex'] });

    // A typed message is checked right away, so its length and hex validity show while typing.
    const checkTypedMessage = () => {
        if (getValues('message') !== '') {
            trigger('message');
        } else if (!isSubmitted) {
            // Deleting the message drops its error; the empty field is reported on blur or submit.
            clearErrors('message');
        }
    };

    const { ref, ...messageField } = register('message', { onChange: checkTypedMessage });
    const error = errors.message?.message as TranslationKey | undefined;

    return (
        <Textarea
            labelLeft={<Translation id="TR_MESSAGE" />}
            labelRight={
                isSubmitSuccessful ? (
                    <SignVerifyCopyButton value={message} data-testid="@sign-verify/copy-message" />
                ) : (
                    <Switch
                        label={<Translation id="TR_HEX_FORMAT" />}
                        labelPosition="start"
                        isChecked={hex}
                        onChange={isHex => {
                            // The switch changes without a change event, so it leaves a failed
                            // verification itself.
                            clearErrors('root');
                            setValue('hex', isHex);
                            checkTypedMessage();
                        }}
                    />
                )
            }
            innerRef={ref}
            {...messageField}
            readOnly={isSubmitSuccessful}
            hasError={error !== undefined || errors.root?.type === VERIFICATION_FAILED}
            characterCount={
                isSubmitSuccessful
                    ? undefined
                    : { current: message.length, max: MAX_LENGTH_MESSAGE }
            }
            bottomText={error ? <Translation id={error} /> : null}
            rows={4}
            data-testid="@sign-verify/message"
        />
    );
};
