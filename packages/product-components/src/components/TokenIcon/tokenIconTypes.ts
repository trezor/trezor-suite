import { type ReactNode } from 'react';

import { type FrameProps, type FramePropsKeys } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

export const allowedTokenIconSizes = [16, 20, 24, 32, 40, 48, 64] as const;
export type TokenIconSize = (typeof allowedTokenIconSizes)[number];

export const allowedTokenIconFrameProps = ['margin'] as const satisfies FramePropsKeys[];
export type AllowedFrameProps = Pick<FrameProps, (typeof allowedTokenIconFrameProps)[number]>;

export interface TokenIconProps extends AllowedFrameProps {
    networkSymbol: NetworkSymbol;
    contractAddress?: string | null;
    size?: TokenIconSize;
    showNetworkIcon?: boolean;
    shouldTryToFetch?: boolean;
    placeholderWithTooltip?: boolean;
    placeholder?: string;
    /** Shown instead of the initial of `placeholder` when the token has no logo. */
    fallbackIcon?: ReactNode;
    'data-testid'?: string;
    isBordered?: boolean;
    isTransparent?: boolean;
    /**
     * If the token is a wrapped native token (e.g. WETH), this prop determines whether to show the icon of the token itself or its network icon.
     */
    wrappedTokenIcon?: 'token' | 'network';
}
