import { type StylesConfig } from 'react-select';

import { type CSSObject } from 'styled-components';

import { zIndices } from '@trezor/theme';

import { type SelectMenuAlign } from './types';
import { type InputSize } from '../types';
import { mapSizeToHeight } from '../utils';

type CreateSelectStylesParams = {
    size: InputSize;
    menuPortalZIndex?: number;
    menuAlign?: SelectMenuAlign;
};

export const createSelectStyles = <OptionType>({
    size,
    menuPortalZIndex,
    menuAlign = 'start',
}: CreateSelectStylesParams): StylesConfig<OptionType, false> => ({
    // react-select's own minimum is 38px, taller than the small size.
    control: base => ({
        ...base,
        minHeight: mapSizeToHeight(size),
    }),
    menuPortal: base => ({
        ...(base as Record<string, CSSObject>),
        zIndex: menuPortalZIndex ?? zIndices.selectMenu,
    }),
    menu: base => ({
        ...base,
        ...(menuAlign === 'end' && {
            right: 0,
            width: 'max-content',
        }),
    }),
});
