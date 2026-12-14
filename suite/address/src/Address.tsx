import { useSelector } from 'react-redux';

import styled, { type RuleSet, css } from 'styled-components';

import {
    type DeviceRootState,
    selectDeviceInternalModel,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { AddressFormatter, clearAddressPrefix } from '@suite-common/formatters';
import { selectAddressDisplayType } from '@suite-common/wallet-core';
import { IconButton, Row, Text, type TextProps, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { DEFAULT_FLAGSHIP_MODEL } from '@trezor/device';
import { DeviceModelInternal } from '@trezor/device-utils';
import { CopyIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { type TypographyStyle } from '@trezor/theme';

import { copyAddressToClipboard } from './copyAddressActions';

const REGEXP_ADDRESS_CHUNKS = /((?:\S+\s){3}\S+)\s/g;

const mapDeviceModelToFontStyle = (deviceModelInternal: DeviceModelInternal): RuleSet<object> => {
    switch (deviceModelInternal) {
        case DeviceModelInternal.T1B1:
        case DeviceModelInternal.T2B1:
        case DeviceModelInternal.T3B1:
            return css`
                font-family: 'PixelOperatorMono8', monospace;
                font-size: 0.75em;
            `;
        case DeviceModelInternal.T2T1:
        case DeviceModelInternal.T3T1:
        case DeviceModelInternal.T3W1:
        default:
            return css`
                font-family: RobotoMono, monospace;
            `;
    }
};

const AddressWrapper = styled.p<{ $device?: DeviceModelInternal; $isUnderlined: boolean }>`
    ${({ $isUnderlined }) => $isUnderlined && 'text-decoration: underline;'}
    ${({ $device }) =>
        $device &&
        css`
            ${mapDeviceModelToFontStyle($device)};
            white-space: pre-wrap;
        `};
`;

const addNewlineAfterEveryFourthChunk = (value: string) =>
    value?.replace(REGEXP_ADDRESS_CHUNKS, '$1\n') ?? value;

type AddressBaseProps = {
    value: string;
    isChunked?: boolean;
    'data-testid'?: string;
    typographyStyle?: TypographyStyle;
    intent?: TextProps['intent'];
    priority?: TextProps['priority'];
    isDisabled?: TextProps['isDisabled'];
    isCopyAllowed?: boolean;
    isUnderlined?: boolean;
    truncatedFormat?: 'long' | 'short';
    onCopy?: () => void;
};

type AddressDisplayProps =
    | {
          isTruncated?: boolean;
          isDeviceRendered?: false;
      }
    | {
          isTruncated?: false;
          isDeviceRendered: true;
      };

export type AddressProps = AddressBaseProps & AddressDisplayProps;

export const Address = ({
    value,
    isTruncated = false,
    isChunked,
    isDeviceRendered = false,
    typographyStyle,
    intent,
    priority,
    isDisabled,
    'data-testid': dataTestId,
    isCopyAllowed = false,
    isUnderlined = false,
    truncatedFormat = 'long',
    onCopy,
}: AddressProps) => {
    const { dispatch } = useServices(injectDispatch);
    // TODO(device-key): Take the device that shows the address from the caller (the device of the
    // verified or signing account); the selected device can be another model, with another font.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceModelInternal =
        useSelector((state: DeviceRootState) =>
            selectDeviceInternalModel(state, selectedDeviceKey),
        ) || DEFAULT_FLAGSHIP_MODEL;
    const isChunkedSettings = useSelector(selectAddressDisplayType);
    const isAddressChunked = isChunked ?? isChunkedSettings === 'chunked';

    const addressWithoutPrefix = clearAddressPrefix(value);
    const formattedValue = AddressFormatter.format(addressWithoutPrefix, {
        format: isTruncated ? truncatedFormat : 'full',
        isChunked: isAddressChunked,
    });
    const formattedValueFull = AddressFormatter.format(addressWithoutPrefix, {
        format: 'full',
        isChunked: isAddressChunked,
    });

    const deviceRenderedIndent = isAddressChunked && value.startsWith('0x') ? '  ' : '';
    const deviceRenderedValue =
        deviceRenderedIndent + addNewlineAfterEveryFourthChunk(formattedValueFull);

    const onManualCopy = (e: React.ClipboardEvent) => {
        const selection = window.getSelection()?.toString();

        e.preventDefault();
        e.clipboardData?.setData('text/plain', selection?.replace(/\s/g, '') ?? value);
    };

    return (
        <Tooltip
            isActive={isTruncated && isCopyAllowed}
            content={
                <Row gap={8}>
                    <Text onCopy={onManualCopy}>{formattedValueFull}</Text>
                    <IconButton
                        icon={CopyIcon}
                        size="small"
                        intent="neutral"
                        priority="secondary"
                        isInverse
                        onClick={e => {
                            e.stopPropagation();

                            if (onCopy) {
                                onCopy();
                            } else {
                                dispatch(copyAddressToClipboard(value));
                            }
                        }}
                        tooltip={{ isActive: false }}
                    />
                </Row>
            }
            display="inline-flex"
        >
            <Text
                typographyStyle={typographyStyle}
                intent={intent}
                priority={priority}
                isDisabled={isDisabled}
                isTabular
                overflowWrap="anywhere"
            >
                <AddressWrapper
                    onCopy={onManualCopy}
                    data-testid={dataTestId}
                    id={value}
                    $device={isDeviceRendered ? deviceModelInternal : undefined}
                    $isUnderlined={isUnderlined}
                >
                    {isDeviceRendered ? deviceRenderedValue : formattedValue}
                </AddressWrapper>
            </Text>
        </Tooltip>
    );
};
