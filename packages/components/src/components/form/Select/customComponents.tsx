import { type ReactNode, useEffect, useEffectEvent, useRef } from 'react';
import {
    type ControlProps,
    type DropdownIndicatorProps,
    type GroupHeadingProps,
    type GroupProps,
    type IndicatorsContainerProps,
    type MenuListProps,
    type MenuProps,
    type OptionProps,
    type PlaceholderProps,
    type SingleValueProps,
    type ValueContainerProps,
    components,
} from 'react-select';

import { useMergeRefs } from '@floating-ui/react';
import styled from 'styled-components';

import { CaretDownIcon } from '@trezor/icons';

import type { CustomSelectProps, Option as OptionType } from './types';
import { useScrollShadow } from '../../../utils/useScrollShadow';
import { Box } from '../../Box/Box';
import { Column, Row } from '../../Flex/Flex';
import { Icon } from '../../Icon/Icon';
import { Spinner } from '../../loaders/Spinner/Spinner';
import { Text } from '../../typography/Text/Text';
import { FloatingLabel } from '../FloatingLabel';
import { InputWrapper } from '../InputWrapper';
import { type InputSize } from '../types';
import {
    INPUT_PADDING,
    mapSizeToHeight,
    mapSizeToPaddingTop,
    mapSizeToTypographyStyle,
} from '../utils';

const DropdownWrapper = styled.div<{ $isOpen: boolean }>`
    transform: ${({ $isOpen }) => ($isOpen ? 'rotate(180deg)' : 'rotate(0deg)')};
    transition: transform 0.2s ease-in-out;
`;

// The control can grow beyond its minimum height when the value wraps to multiple lines,
// so the label is anchored to the middle of the first row instead of the whole control.
const SelectFloatingLabel = styled(FloatingLabel)<{ $size: InputSize }>`
    top: ${({ $size }) => mapSizeToHeight($size) / 2}px;
`;

type ControlComponentProps = ControlProps<OptionType, false> & {
    'data-testid'?: string;
    hasError?: boolean;
    label?: ReactNode;
    size: InputSize;
    isClean?: boolean;
};

export const Control = ({
    'data-testid': dataTest,
    children,
    hasError,
    label,
    size,
    isClean,
    ...props
}: ControlComponentProps) => {
    const {
        isDisabled,
        hasValue,
        isFocused,
        selectProps: { isLoading, placeholder },
    } = props;

    return (
        <components.Control {...props}>
            <InputWrapper
                hasError={hasError}
                isDisabled={isDisabled || isLoading}
                size={size}
                isClean={isClean}
            >
                {label && !isLoading && !isClean && (
                    <SelectFloatingLabel
                        $isActive={hasValue || !!placeholder || isFocused}
                        $isDisabled={isDisabled}
                        $size={size}
                    >
                        {label}
                    </SelectFloatingLabel>
                )}
                <Row
                    minHeight={isClean ? undefined : mapSizeToHeight(size)}
                    gap={4}
                    padding={isClean ? undefined : { horizontal: INPUT_PADDING }}
                    overflow="hidden"
                    data-testid={dataTest ? `${dataTest}/input` : undefined}
                    cursor="pointer"
                >
                    {children}
                </Row>
            </InputWrapper>
        </components.Control>
    );
};

export const Menu = ({ children, ...props }: MenuProps<OptionType, false>) => {
    const { isMenuFullWidth } = props.selectProps as typeof props.selectProps & CustomSelectProps;

    return (
        <components.Menu {...props}>
            <Box
                flex="1"
                minWidth={140}
                borderRadius={16}
                backgroundColor="surfaceFillModeless"
                borderColor="surfaceBorderModeless"
                borderWidth={1}
                shadow="surfaceShadowModeless"
                overflow="auto"
                width={isMenuFullWidth ? '100%' : 'fit-content'}
            >
                {children}
            </Box>
        </components.Menu>
    );
};

export const MenuList = ({ children, innerRef, ...props }: MenuListProps<OptionType, false>) => {
    const isGrouped = props.selectProps.options.some(option => option.options);
    const { scrollElementRef, ScrollSentinels, ShadowTop, ShadowBottom } = useScrollShadow({
        backgroundColor: 'surfaceFillModeless',
    });
    const ref = useMergeRefs([innerRef, scrollElementRef]);

    return (
        <Box position={{ type: 'relative' }}>
            <ShadowTop />
            <components.MenuList
                {...props}
                innerRef={ref}
                innerProps={{
                    ...props.innerProps,
                    style: {
                        ...props.innerProps.style,
                        padding: 8,
                    },
                }}
            >
                <Column gap={isGrouped ? 12 : 0} position={{ type: 'relative' }}>
                    <ScrollSentinels />
                    {children}
                </Column>
            </components.MenuList>
            <ShadowBottom />
        </Box>
    );
};

export const GroupHeading = ({ children, ...props }: GroupHeadingProps<OptionType, false>) =>
    children ? (
        <components.GroupHeading {...props}>
            <Text
                as="div"
                intent="neutral"
                priority="secondary"
                typographyStyle="body-xs"
                padding={{ horizontal: 8, vertical: 4 }}
            >
                {children}
            </Text>
        </components.GroupHeading>
    ) : null;

export const Group = ({ children, ...props }: GroupProps<OptionType, false>) => (
    <components.Group {...props}>
        <Column>{children}</Column>
    </components.Group>
);

type OptionComponentProps = OptionProps<OptionType, false> & {
    'data-testid'?: string;
    size: InputSize;
};

export const Option = ({
    'data-testid': dataTest,
    size,
    children,
    ...props
}: OptionComponentProps) => {
    const ref = useRef<HTMLDivElement>(undefined);

    const scrollSelectedIntoView = useEffectEvent(() => {
        if (props.isSelected) {
            ref.current?.scrollIntoView({ block: 'nearest' });
        }
    });

    useEffect(() => {
        scrollSelectedIntoView();
    }, []);

    return (
        <components.Option
            {...props}
            innerRef={ref as any}
            innerProps={
                {
                    ...props.innerProps,
                    'data-testid': `${dataTest}/option/${
                        typeof props.data.value === 'string' ? props.data.value : props.label
                    }`,
                    style: {
                        ...props.innerProps.style,
                        scrollMarginTop: 8,
                    },
                } as OptionProps<OptionType, false>['innerProps']
            }
        >
            <Box
                borderRadius={8}
                backgroundColor={
                    props.isFocused && !props.isDisabled ? 'elementFillGhostHovered' : undefined
                }
                cursor={props.isDisabled ? 'default' : 'pointer'}
                padding={{ vertical: 6, horizontal: 8 }}
            >
                <Text
                    as="div"
                    intent="neutral"
                    typographyStyle={mapSizeToTypographyStyle(size)}
                    isDisabled={props.isDisabled}
                >
                    {children}
                </Text>
            </Box>
        </components.Option>
    );
};

type ValueContainerComponentProps = ValueContainerProps<OptionType> & {
    minValueWidth?: number;
    hasLabel?: boolean;
    size: InputSize;
};

export const ValueContainer = ({
    children,
    minValueWidth,
    hasLabel,
    size,
    ...props
}: ValueContainerComponentProps) =>
    props.selectProps.isLoading ? null : (
        <Row
            minWidth={minValueWidth}
            flex="1"
            overflow="hidden"
            padding={{
                top: hasLabel ? mapSizeToPaddingTop(size) : 0,
            }}
            cursor={props.selectProps.isSearchable ? 'text' : 'inherit'}
        >
            {children}
        </Row>
    );

export const SingleValue = ({ children }: SingleValueProps<OptionType>) => (
    // full width so a formatOptionLabel row can align its own content, instead of shrinking to fit
    <Text
        ellipsisLineCount={1}
        as="div"
        width="100%"
        maxWidth="100%"
        intent="neutral"
        priority="primary"
    >
        {children}
    </Text>
);

export const IndicatorsContainer = ({
    children,
    ...props
}: IndicatorsContainerProps<OptionType>) => (
    <Row justifyContent="space-between" width={props.selectProps.isLoading ? '100%' : 'auto'}>
        {children}
    </Row>
);

export const DropdownIndicator = (props: DropdownIndicatorProps) => (
    <DropdownWrapper $isOpen={props.selectProps.menuIsOpen}>
        <Icon
            as={CaretDownIcon}
            size={20}
            {...(props.isDisabled
                ? { isDisabled: true }
                : { intent: 'neutral', priority: 'secondary' })}
        />
    </DropdownWrapper>
);

export const LoadingIndicator = () => <Spinner size={20} />;

export const Placeholder = ({ children }: PlaceholderProps<OptionType>) => (
    <Text ellipsisLineCount={1} isDisabled as="div">
        {children}
    </Text>
);
