import styled from 'styled-components';

import { type AllocationSegment } from './accountAllocationUtils';
import { getSegmentColour } from './allocationColours';

// The gap between segments is the page showing through, which separates neighbours without a
// border of yet another colour.
const Bar = styled.div`
    display: flex;
    gap: 2px;
    width: 100%;
    height: 12px;
`;

type SegmentProps = {
    $share: number;
    $position: number;
    $isOther: boolean;
};

const Segment = styled.span<SegmentProps>`
    flex: ${({ $share }) => $share} 0 4px;
    min-width: 4px;
    background: ${({ theme, $position, $isOther }) =>
        getSegmentColour({ theme, position: $position, isOther: $isOther })};

    &:first-child {
        border-radius: 4px 0 0 4px;
    }

    &:last-child {
        border-radius: 0 4px 4px 0;
    }

    &:only-child {
        border-radius: 4px;
    }
`;

type AllocationBarProps = {
    segments: readonly AllocationSegment[];
};

/** One bar split by each asset's share. The legend under it carries the names and numbers. */
export const AllocationBar = ({ segments }: AllocationBarProps) => (
    <Bar aria-hidden data-testid="@north-star/allocation/bar">
        {segments.map((segment, position) => (
            <Segment
                key={segment.key}
                $share={segment.share}
                $position={position}
                $isOther={segment.kind === 'other'}
            />
        ))}
    </Bar>
);
