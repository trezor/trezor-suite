import styled from 'styled-components';

import { type SpacingValue } from '@trezor/theme';

import { type GridAlignItems, type GridJustifyContent } from './types';
import {
    type FrameProps,
    type FramePropsKeys,
    pickAndPrepareFrameProps,
    withFrameProps,
} from '../../utils/frameProps';
import { type TransientProps } from '../../utils/transientProps';

export const allowedGridFrameProps: FramePropsKeys[] = [
    'margin',
    'padding',
    'width',
    'height',
    'flex',
    'overflow',
    'borderRadius',
];
type AllowedFrameProps = Pick<FrameProps, (typeof allowedGridFrameProps)[number]>;

const Container = styled.div<
    TransientProps<AllowedFrameProps> & {
        $columns: number | string;
        $rowGap: SpacingValue;
        $columnGap: SpacingValue;
        $alignItems: GridAlignItems;
        $justifyContent: GridJustifyContent;
        $forceEqualColumns: boolean;
    }
>`
    display: grid;
    gap: ${({ $rowGap, $columnGap }) => `${$rowGap}px ${$columnGap}px`};
    grid-template-columns: ${({ $columns, $forceEqualColumns }) =>
        typeof $columns === 'number'
            ? `repeat(${$columns}, minmax(${$forceEqualColumns ? '0' : 'min-content'}, 1fr))`
            : $columns};
    align-items: ${({ $alignItems }) => $alignItems};
    justify-content: ${({ $justifyContent }) => $justifyContent};

    ${withFrameProps}
`;

export type GridProps = AllowedFrameProps & {
    gap?: SpacingValue;
    rowGap?: SpacingValue;
    columnGap?: SpacingValue;
    alignItems?: GridAlignItems;
    justifyContent?: GridJustifyContent;
    columns: number | string;
    children: React.ReactNode;
    forceEqualColumns?: boolean;
    'data-testid'?: string;
};

export const Grid = ({
    columns,
    gap = 0,
    rowGap = gap,
    columnGap = gap,
    alignItems = 'normal',
    justifyContent = 'normal',
    children,
    forceEqualColumns = false,
    'data-testid': dataTestId,
    ...rest
}: GridProps) => {
    const frameProps = pickAndPrepareFrameProps(rest, allowedGridFrameProps);

    return (
        <Container
            data-testid={dataTestId}
            data-component="Grid"
            $columns={columns}
            $rowGap={rowGap}
            $columnGap={columnGap}
            $forceEqualColumns={forceEqualColumns}
            $alignItems={alignItems}
            $justifyContent={justifyContent}
            {...frameProps}
        >
            {children}
        </Container>
    );
};
