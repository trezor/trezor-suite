import { type ReactNode } from 'react';

import {
    type SignVerifyFieldProps,
    type SignVerifyMessageValue,
    type SignVerifyPage,
} from '@suite-common/sign-verify';
import { Box, HStack, Input, InputWrapper, Switch, Text } from '@suite-native/atoms';
import { Translation, useTranslate } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { SignVerifyCopyButton } from './SignVerifyCopyButton';

const hexSwitchStyle = prepareNativeStyle(() => ({
    position: 'absolute',
    alignSelf: 'flex-end',
    zIndex: 1,
}));

type SignVerifyMessageProps = SignVerifyFieldProps<SignVerifyMessageValue> & {
    error?: ReactNode;
    page: SignVerifyPage;
    isCompleted: boolean;
    hasFailedVerification?: boolean;
};

export const defaultMessageErrorRenderers = {
    MessageRequired: () => <Translation id="forms.errors.mixed.required" />,
    MessageTooLong: () => <Translation id="forms.errors.string.max" />,
    MessageNotHex: () => <Translation id="signAndVerify.hex.invalid" />,
};

export const SignVerifyMessage = ({
    value,
    onChange,
    onBlur,
    error,
    page,
    isCompleted,
    hasFailedVerification = false,
}: SignVerifyMessageProps) => {
    const { translate } = useTranslate();
    const { applyStyle } = useNativeStyles();

    return (
        <Box>
            {page === 'sign' && (
                <HStack style={applyStyle(hexSwitchStyle)}>
                    <Text>
                        <Translation id="signAndVerify.hex.label" />
                    </Text>
                    <Switch
                        isChecked={value.hex}
                        isDisabled={isCompleted}
                        onChange={hex => onChange({ ...value, hex })}
                    />
                </HStack>
            )}
            <InputWrapper label={translate('signAndVerify.message.label')} error={error}>
                <Input
                    labelType="outsideLabel"
                    value={value.text}
                    onChangeText={text => onChange({ ...value, text })}
                    onBlur={onBlur}
                    readOnly={isCompleted}
                    hasError={error !== undefined || hasFailedVerification}
                    rightIcon={isCompleted && <SignVerifyCopyButton value={value.text} />}
                    multiline
                />
            </InputWrapper>
        </Box>
    );
};
