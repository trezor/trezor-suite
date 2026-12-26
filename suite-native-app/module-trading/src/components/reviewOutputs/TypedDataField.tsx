import { Text, VStack } from '@suite-native/atoms';
import { type TypedDataLine } from '@trezor/network-ethereum-suite-common';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const INDENT_WIDTH = 6;
// Keeps room for the value of a deeply nested field.
const MAX_INDENT = 20;

const fieldStyle = prepareNativeStyle<{ indent: number }>((_, { indent }) => ({
    paddingLeft: Math.min(indent, MAX_INDENT) * INDENT_WIDTH,
}));

/** Shows a field's label above its value, indented by its nesting. */
export const TypedDataField = ({ prefix, label, value }: TypedDataLine) => {
    const { applyStyle } = useNativeStyles();
    const listMarker = prefix.trimStart();
    const indent = prefix.length - listMarker.length;

    return (
        <VStack spacing="sp2" style={applyStyle(fieldStyle, { indent })}>
            {label !== undefined && (
                <Text variant="body-xs" color="contentSecondary">
                    {`${listMarker}${label}`}
                </Text>
            )}
            {value !== undefined && (
                <Text variant="body-sm" selectable>
                    {label === undefined ? `${listMarker}${value}` : value}
                </Text>
            )}
        </VStack>
    );
};
