import styled from 'styled-components';

import { AssetIcon } from '@suite/assets';
import { Icon } from '@trezor/components';
import { exhaustive } from '@trezor/type-utils';

import { type GlobalSearchIcon } from './globalSearchTypes';

const ICON_BOX_SIZE = 32;

const IconBox = styled.div`
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: ${ICON_BOX_SIZE}px;
    height: ${ICON_BOX_SIZE}px;
    border-radius: 8px;
    background: ${({ theme }) => theme.elementFillNeutralSoft};
    color: ${({ theme }) => theme.contentSecondary};
`;

type GlobalSearchResultIconProps = {
    icon: GlobalSearchIcon;
};

export const GlobalSearchResultIcon = ({ icon }: GlobalSearchResultIconProps) => {
    switch (icon.type) {
        case 'icon':
            return (
                <IconBox>
                    <Icon as={icon.icon} size={16} pointerEvents="none" />
                </IconBox>
            );
        case 'asset':
            return (
                <AssetIcon
                    networkSymbol={icon.networkSymbol}
                    contractAddress={icon.contractAddress}
                    size={ICON_BOX_SIZE}
                />
            );
        default:
            return exhaustive(icon);
    }
};
