import styled from 'styled-components';

import { type Color, type SpacingValue, getBorderRadiusCssValue } from '@trezor/theme';

import { type FrameProps, type FramePropsKeys } from '../../utils/frameProps';
import { Row } from '../Flex/Flex';

export const allowedSegmentedBarFrameProps = [
    'margin',
    'width',
    'maxWidth',
] as const satisfies FramePropsKeys[];
type AllowedFrameProps = Pick<FrameProps, (typeof allowedSegmentedBarFrameProps)[number]>;

export type SegmentedBarSegment = {
    value: number;
    color: Color;
};

export type SegmentedBarProps = AllowedFrameProps & {
    segments: readonly SegmentedBarSegment[];
    height?: number;
    gap?: SpacingValue;
    'data-testid'?: string;
};

/** Flex goes in `style`: a styled prop adds CSS rules per value that are never removed. */
const Segment = styled.div<{ $height: number; $color: Color }>`
    height: ${({ $height }) => $height}px;
    border-radius: ${getBorderRadiusCssValue('full')};
    background: ${({ theme, $color }) => theme[$color]};
`;

export const SegmentedBar = ({
    segments,
    height = 6,
    gap = 4,
    'data-testid': dataTestId,
    ...rest
}: SegmentedBarProps) => (
    <Row gap={gap} data-component="SegmentedBar" data-testid={dataTestId} {...rest}>
        {segments
            .filter(({ value }) => value > 0)
            .map(({ value, color }, index) => (
                <Segment
                    key={index}
                    data-testid={dataTestId ? `${dataTestId}/segment` : undefined}
                    style={{ flex: value }}
                    $height={height}
                    $color={color}
                />
            ))}
    </Row>
);
