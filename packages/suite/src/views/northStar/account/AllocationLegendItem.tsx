import styled from 'styled-components';

import { AssetName } from '@suite/assets';
import { Translation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { Row, Text } from '@trezor/components';

import { type AllocationSegment, formatAllocationPercent } from './accountAllocationUtils';
import { getSegmentColour } from './allocationColours';

type SwatchProps = {
    $position: number;
    $isOther: boolean;
};

const Swatch = styled.span<SwatchProps>`
    flex: 0 0 10px;
    width: 10px;
    height: 10px;
    border-radius: 4px;
    background: ${({ theme, $position, $isOther }) =>
        getSegmentColour({ theme, position: $position, isOther: $isOther })};
`;

type AllocationLegendItemProps = {
    segment: AllocationSegment;
    position: number;
};

/** A segment in words: its colour, the asset, its network where that matters, and its share. */
export const AllocationLegendItem = ({ segment, position }: AllocationLegendItemProps) => (
    <Row as="li" gap={8} data-testid={`@north-star/allocation/legend/${position}`}>
        <Swatch $position={position} $isOther={segment.kind === 'other'} aria-hidden />
        <Text typographyStyle="body-sm">
            {segment.kind === 'other' ? (
                <Translation id="TR_NS_ALLOCATION_OTHER" />
            ) : (
                <AssetName
                    networkSymbol={segment.networkSymbol}
                    contractAddress={segment.contractAddress}
                />
            )}
        </Text>
        {segment.kind === 'asset' && segment.isNetworkShown && (
            <Text typographyStyle="body-sm" color="contentTertiary">
                {getNetwork(segment.networkSymbol).name}
            </Text>
        )}
        <Text typographyStyle="body-sm" color="contentSecondary" isTabular>
            {formatAllocationPercent(segment.share)}
        </Text>
    </Row>
);
