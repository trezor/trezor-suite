import { type MutableRefObject, type ReactNode } from 'react';

import { type Placement, type ShiftOptions } from '@floating-ui/react';
import styled, { useTheme } from 'styled-components';

import { QuestionIcon } from '@trezor/icons';
import { type ZIndexValues, zIndices } from '@trezor/theme';

import { TooltipArrow } from './TooltipArrow';
import { TooltipBox, type TooltipBoxProps } from './TooltipBox';
import { TOOLTIP_DELAY_SHORT, type TooltipDelay } from './TooltipDelay';
import { TooltipContent, TooltipFloatingUi, TooltipTrigger } from './TooltipFloatingUi';
import {
    type FrameProps,
    type FramePropsKeys,
    pickAndPrepareFrameProps,
    withFrameProps,
} from '../../utils/frameProps';
import { type TransientProps } from '../../utils/transientProps';
import { Icon } from '../Icon/Icon';

export type TooltipInteraction = 'none' | 'hover';

export const allowedTooltipFrameProps = [
    'cursor',
    'display',
    'margin',
    'width',
    'maxWidth',
    'minWidth',
    'flex',
] as const satisfies FramePropsKeys[];
export type AllowedFrameProps = Pick<FrameProps, (typeof allowedTooltipFrameProps)[number]>;

const Content = styled.div<TransientProps<AllowedFrameProps> & { $isUnderlined: boolean }>`
    display: flex;
    align-items: center;
    gap: 4px;
    text-decoration: ${({ $isUnderlined }) => ($isUnderlined ? 'underline dotted' : 'inherit')};

    ${withFrameProps}
`;

type ManagedModeProps = {
    isOpen?: boolean;

    delayShow?: undefined;
    delayHide?: undefined;
};

type UnmanagedModeProps = {
    isOpen?: undefined;

    delayShow?: TooltipDelay;
    delayHide?: TooltipDelay;
};

type TooltipUiProps = {
    isActive?: boolean;
    children: ReactNode;
    offset?: number;
    shift?: ShiftOptions;
    placement?: Placement;
    hasArrow?: boolean;
    hasIcon?: boolean;
    isUnderlined?: boolean;
    appendTo?: HTMLElement | null | MutableRefObject<HTMLElement | null>;
    zIndex?: ZIndexValues;
    disableFlip?: boolean;
    as?: 'div' | 'span';
    tabIndex?: number;
    onVisibilityChange?: (open: boolean) => void;
} & AllowedFrameProps;

export type ManagedTooltipProps = ManagedModeProps & TooltipUiProps & TooltipBoxProps;
export type UnmanagedTooltipProps = UnmanagedModeProps & TooltipUiProps & TooltipBoxProps;

export type TooltipProps = ManagedTooltipProps | UnmanagedTooltipProps;

export const Tooltip = ({
    isActive = true,
    placement = 'top',
    children,
    delayShow = TOOLTIP_DELAY_SHORT,
    delayHide = TOOLTIP_DELAY_SHORT,
    tooltipMaxWidth = 400,
    offset = 12,
    content,
    addon,
    isOpen,
    hasArrow = true,
    hasIcon = false,
    isUnderlined = false,
    appendTo,
    shift,
    zIndex = zIndices.tooltip,
    disableFlip = false,
    as = 'div',
    tabIndex,
    onVisibilityChange,
    ...rest
}: TooltipProps) => {
    const theme = useTheme();
    const frameProps = pickAndPrepareFrameProps(
        rest,
        allowedTooltipFrameProps,
    ) as TransientProps<AllowedFrameProps>;

    if (!content || !children) {
        return <>{children}</>;
    }

    const delayConfiguration = { open: delayShow, close: delayHide };

    return (
        <TooltipFloatingUi
            isActive={isActive}
            placement={placement}
            isOpen={isOpen}
            onVisibilityChange={onVisibilityChange}
            offset={offset}
            shift={shift}
            delay={delayConfiguration}
            disableFlip={disableFlip}
        >
            <TooltipTrigger>
                <Content
                    as={as}
                    tabIndex={tabIndex}
                    data-component="Tooltip"
                    $isUnderlined={isUnderlined}
                    {...frameProps}
                >
                    {children}
                    {hasIcon && isActive && <Icon as={QuestionIcon} size={16} />}
                </Content>
            </TooltipTrigger>

            <TooltipContent
                data-testid="@tooltip"
                style={{ zIndex }}
                arrowRender={
                    hasArrow
                        ? props => (
                              <TooltipArrow
                                  {...props}
                                  fill={theme.surfaceFillModelessNeutralDark}
                              />
                          )
                        : undefined
                }
                appendTo={appendTo}
                onClick={e => e.stopPropagation()}
            >
                <TooltipBox content={content} addon={addon} tooltipMaxWidth={tooltipMaxWidth} />
            </TooltipContent>
        </TooltipFloatingUi>
    );
};
