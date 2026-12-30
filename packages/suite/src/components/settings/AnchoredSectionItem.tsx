import { type ComponentProps } from 'react';

import { useAnchor } from '@suite/router';
import { SectionItem } from '@trezor/product-components';

type AnchoredSectionItemProps = ComponentProps<typeof SectionItem> & {
    anchorId: string;
    'data-testid'?: never;
    ref?: never;
    shouldHighlight?: never;
};

export const AnchoredSectionItem = ({ anchorId, ...props }: AnchoredSectionItemProps) => {
    const { anchorRef, shouldHighlight } = useAnchor(anchorId);

    return (
        <SectionItem
            {...props}
            data-testid={anchorId}
            ref={anchorRef}
            shouldHighlight={shouldHighlight}
        />
    );
};
