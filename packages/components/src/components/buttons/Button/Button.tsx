import styled from 'styled-components';

import { ArrowLineUpRightIcon } from '@trezor/icons';

import {
    type FrameProps,
    type FramePropsKeys,
    pickAndPrepareFrameProps,
    withFrameProps,
} from '../../../utils/frameProps';
import { type TransientProps } from '../../../utils/transientProps';
import { Box } from '../../Box/Box';
import { Row } from '../../Flex/Flex';
import { Icon, type IconComponent } from '../../Icon/Icon';
import { ShortcutBadge } from '../../ShortcutBadge/ShortcutBadge';
import { Spinner } from '../../loaders/Spinner/Spinner';
import { Text } from '../../typography/Text/Text';
import { NEW_BUTTON_MIN_WIDTH, resolveButtonIntent, useButtonVariant } from '../buttonVariant';
import {
    type ButtonIntent,
    type ButtonPriority,
    type ButtonSize,
    type CommonButtonProps,
} from '../types';
import {
    commonButtonStyles,
    mapPropsToCSS,
    mapPropsToColorToken,
    mapSizeToBorderRadius,
    mapSizeToIconSize,
    mapSizeToTypographyStyle,
    pickButtonProps,
} from '../utils';
import { mapSizeToGap, mapSizeToPadding } from './utils';
import { type Keys } from '../../ShortcutBadge/keyboardKeys';

export const allowedButtonFrameProps = [
    'margin',
    'minWidth',
    'maxWidth',
    'width',
    'flex',
] as const satisfies FramePropsKeys[];
export type AllowedButtonFrameProps = Pick<FrameProps, (typeof allowedButtonFrameProps)[number]>;

type ButtonContainerProps = TransientProps<AllowedButtonFrameProps> & {
    $size: ButtonSize;
    $priority: ButtonPriority;
    $intent: ButtonIntent;
    $isInverse: boolean;
    $isFloating: boolean;
    $hasMinWidth: boolean;
    disabled: boolean;
};

const Container = styled.button<ButtonContainerProps>`
    ${commonButtonStyles}

    border-radius: ${({ $size }) => mapSizeToBorderRadius($size)}px;

    ${({ $intent, $priority, disabled, $isInverse, $isFloating, theme }) =>
        mapPropsToCSS($intent, $priority, disabled, $isInverse, theme, $isFloating)}

    /* Before withFrameProps, so an explicit minWidth prop still wins. */
    ${({ $hasMinWidth }) => $hasMinWidth && `min-width: ${NEW_BUTTON_MIN_WIDTH}px;`}

    ${withFrameProps}
`;

export type ButtonProps = CommonButtonProps &
    AllowedButtonFrameProps & {
        size?: ButtonSize;
        iconLeft?: IconComponent;
        iconRight?: IconComponent;
        children: React.ReactNode;
        'data-testid'?: string;
        'data-component'?: string;
        shortcut?: Keys[];
    };

export const Button = ({
    'data-testid': dataTestId,
    'data-component': dataComponent = 'Button',
    children,
    iconLeft,
    iconRight,
    shortcut,
    size = 'medium',
    isFloating = false,
    ...props
}: ButtonProps) => {
    const frameProps = pickAndPrepareFrameProps(props, allowedButtonFrameProps);
    const variant = useButtonVariant();
    const { intent: requestedIntent, priority, isInverse, ...buttonProps } = pickButtonProps(props);
    const intent = resolveButtonIntent(requestedIntent, variant);
    const colorToken = mapPropsToColorToken(intent, priority, buttonProps.disabled, isInverse);

    const iconProps = {
        size: mapSizeToIconSize(size),
        color: colorToken,
    };

    return (
        <Container
            data-component={dataComponent}
            data-testid={dataTestId}
            $size={size}
            $priority={priority}
            $isInverse={isInverse}
            $intent={intent}
            $isFloating={isFloating}
            $hasMinWidth={variant === 'new'}
            {...frameProps}
            {...buttonProps}
        >
            <Row
                gap={mapSizeToGap(size)}
                padding={mapSizeToPadding(size)}
                justifyContent="center"
                overflow="hidden"
                width="100%"
            >
                {props.isLoading && (
                    <Spinner
                        isDisabled={true}
                        size={mapSizeToIconSize(size)}
                        data-testid={`${dataTestId}/spinner`}
                    />
                )}
                {iconLeft && !props.isLoading && <Icon as={iconLeft} {...iconProps} />}
                <Box padding={{ horizontal: 4 }} overflow="hidden">
                    <Text
                        as="div"
                        typographyStyle={mapSizeToTypographyStyle(size)}
                        color={colorToken}
                        ellipsisLineCount={1}
                    >
                        {children}
                    </Text>
                </Box>
                {(iconRight || buttonProps.target === '_blank') && (
                    <Icon as={iconRight ?? ArrowLineUpRightIcon} {...iconProps} />
                )}
                {!!shortcut?.length && (
                    <Text as="div" color={colorToken}>
                        <ShortcutBadge shortcut={shortcut} />
                    </Text>
                )}
            </Row>
        </Container>
    );
};

export type { ButtonIntent };
