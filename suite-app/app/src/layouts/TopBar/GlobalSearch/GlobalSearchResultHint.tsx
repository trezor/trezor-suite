import { AssetFiatValue } from '@suite/assets';
import { Text } from '@trezor/components';
import { exhaustive } from '@trezor/type-utils';

import { type GlobalSearchHint } from './globalSearchTypes';

type GlobalSearchResultHintProps = {
    hint: GlobalSearchHint;
};

export const GlobalSearchResultHint = ({ hint }: GlobalSearchResultHintProps) => {
    switch (hint.type) {
        case 'text':
            return (
                <Text typographyStyle="body-sm" priority="secondary" ellipsisLineCount={1}>
                    {hint.text}
                </Text>
            );
        case 'fiat':
            return (
                <Text typographyStyle="body-sm" priority="secondary" isTabular>
                    <AssetFiatValue amount={hint.amount} />
                </Text>
            );
        default:
            return exhaustive(hint);
    }
};
