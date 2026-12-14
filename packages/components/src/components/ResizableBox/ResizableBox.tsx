import { type ReactNode } from 'react';

import styled, { css } from 'styled-components';

import { type ZIndexValues, zIndices } from '@trezor/theme';

import {
    type Direction,
    type Directions,
    type DisabledInterval,
    useResizableBox,
} from './useResizableBox';
import {
    type FrameProps,
    type FramePropsKeys,
    pickAndPrepareFrameProps,
    withFrameProps,
} from '../../utils/frameProps';
import { type TransientProps } from '../../utils/transientProps';

export const allowedResizableBoxFrameProps = ['margin', 'flex'] as const satisfies FramePropsKeys[];
type AllowedResizableBoxFrameProps = Pick<
    FrameProps,
    (typeof allowedResizableBoxFrameProps)[number]
>;

export type ResizableBoxProps = AllowedResizableBoxFrameProps & {
    collapse?: boolean;
    children: ReactNode;
    directions: Directions;
    isLocked?: boolean;
    width?: number;
    minWidth?: number;
    forcedWidth?: number;
    maxWidth?: number;
    height?: number;
    minHeight?: number;
    maxHeight?: number;
    zIndex?: ZIndexValues;
    onWidthResizeEnd?: (width: number) => void;
    onHeightResizeEnd?: (height: number) => void;
    onWidthResizeMove?: (width: number) => void;
    onHeightResizeMove?: (height: number) => void;
    onResizeStart?: (direction: Direction) => void;
    onResizeStop?: (direction: Direction | null) => void;
    disabledWidthInterval?: DisabledInterval;
    disabledHeightInterval?: DisabledInterval;
};

type ContainerProps = TransientProps<AllowedResizableBoxFrameProps> & {
    $activeDirection: Direction | null;
};

type ResizeHandleProps = {
    $direction: Direction;
    $isActive: boolean;
    $isResizing: boolean;
    $zIndex: ZIndexValues;
};

const REACTIVE_AREA_WIDTH = 16;
const BORDER_WIDTH = 4;
const DEFAULT_Z_INDEX = zIndices.draggableComponent;
const HANDLE_DIRECTIONS: readonly Direction[] = ['top', 'left', 'bottom', 'right'];

const getDirectionCursor = (direction: Direction): 'ew-resize' | 'ns-resize' =>
    direction === 'left' || direction === 'right' ? 'ew-resize' : 'ns-resize';

const Container = styled.div<ContainerProps>`
    position: relative;
    box-sizing: border-box;
    max-width: 100%;
    max-height: 100%;
    ${({ $activeDirection }) =>
        $activeDirection &&
        css`
            user-select: none;
            cursor: ${getDirectionCursor($activeDirection)};
        `}

    ${withFrameProps}
`;

const Content = styled.div`
    position: relative;
    width: 100%;
    height: 100%;
    max-width: 100%;
    max-height: 100%;
    box-sizing: border-box;
`;

const directionStyles = {
    top: css`
        top: -${REACTIVE_AREA_WIDTH / 2}px;
        left: 0;
        width: 100%;
        height: ${REACTIVE_AREA_WIDTH}px;
        cursor: ns-resize;

        &::after {
            top: calc(50% - ${BORDER_WIDTH / 2}px);
            left: 0;
            width: 100%;
            height: ${BORDER_WIDTH}px;
        }
    `,
    bottom: css`
        bottom: -${REACTIVE_AREA_WIDTH / 2}px;
        left: 0;
        width: 100%;
        height: ${REACTIVE_AREA_WIDTH}px;
        cursor: ns-resize;

        &::after {
            top: calc(50% - ${BORDER_WIDTH / 2}px);
            left: 0;
            width: 100%;
            height: ${BORDER_WIDTH}px;
        }
    `,
    left: css`
        top: 0;
        left: -${REACTIVE_AREA_WIDTH / 2}px;
        width: ${REACTIVE_AREA_WIDTH}px;
        height: 100%;
        cursor: ew-resize;

        &::after {
            top: 0;
            left: calc(50% - ${BORDER_WIDTH / 2}px);
            width: ${BORDER_WIDTH}px;
            height: 100%;
        }
    `,
    right: css`
        top: 0;
        right: -${REACTIVE_AREA_WIDTH / 2}px;
        width: ${REACTIVE_AREA_WIDTH}px;
        height: 100%;
        cursor: ew-resize;

        &::after {
            top: 0;
            left: calc(50% - ${BORDER_WIDTH / 2}px);
            width: ${BORDER_WIDTH}px;
            height: 100%;
        }
    `,
} as const;

const ResizeHandle = styled.div<ResizeHandleProps>`
    position: absolute;
    touch-action: none;
    z-index: ${({ $zIndex }) => $zIndex};

    &::after {
        position: absolute;
        content: '';
        display: block;
        pointer-events: none;
        background-color: ${({ theme }) => theme.elementBorderFieldFocused};
        opacity: ${({ $isActive }) => ($isActive ? 1 : 0)};
    }

    ${({ $isResizing }) =>
        !$isResizing &&
        css`
            &:hover::after {
                opacity: 1;
            }
        `}

    ${({ $direction }) => directionStyles[$direction]}
`;

export const ResizableBox = ({
    collapse,
    children,
    directions,
    forcedWidth,
    isLocked = false,
    width,
    minWidth = 0,
    maxWidth,
    height,
    minHeight = 0,
    maxHeight,
    zIndex = DEFAULT_Z_INDEX,
    onWidthResizeEnd,
    onHeightResizeEnd,
    onWidthResizeMove,
    onHeightResizeMove,
    onResizeStart,
    onResizeStop,
    disabledWidthInterval,
    disabledHeightInterval,
    ...rest
}: ResizableBoxProps) => {
    const {
        containerRef,
        activeDirection,
        isResizing,
        renderedWidth,
        renderedHeight,
        handleMouseDown,
        handleTouchStart,
    } = useResizableBox({
        collapse,
        directions,
        forcedWidth,
        isLocked,
        width,
        minWidth,
        maxWidth,
        height,
        minHeight,
        maxHeight,
        disabledWidthInterval,
        disabledHeightInterval,
        onWidthResizeEnd,
        onHeightResizeEnd,
        onWidthResizeMove,
        onHeightResizeMove,
        onResizeStart,
        onResizeStop,
    });

    const frameProps = pickAndPrepareFrameProps(rest, allowedResizableBoxFrameProps);

    return (
        <Container
            ref={containerRef}
            data-component="ResizableBox"
            $activeDirection={activeDirection}
            style={{
                width: renderedWidth ? `${renderedWidth}px` : 'auto',
                minWidth: minWidth ? `${minWidth}px` : 'auto',
                maxWidth: maxWidth ? `${maxWidth}px` : undefined,
                height: renderedHeight ? `${renderedHeight}px` : 'auto',
                minHeight: minHeight ? `${minHeight}px` : 'auto',
                maxHeight: maxHeight ? `${maxHeight}px` : undefined,
            }}
            {...frameProps}
        >
            <Content>{children}</Content>
            {!isLocked &&
                HANDLE_DIRECTIONS.map(direction =>
                    directions.includes(direction) ? (
                        <ResizeHandle
                            key={direction}
                            data-direction={direction}
                            $direction={direction}
                            $isActive={activeDirection === direction}
                            $isResizing={isResizing}
                            $zIndex={zIndex}
                            onMouseDown={event => handleMouseDown(direction, event)}
                            onTouchStart={event => handleTouchStart(direction, event)}
                        />
                    ) : null,
                )}
        </Container>
    );
};
