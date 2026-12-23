import styled from 'styled-components';

import { Icon, type IconComponent } from '@trezor/components';
import {
    BriefcaseIcon,
    ChartLineIcon,
    GiftIcon,
    HouseIcon,
    LockIcon,
    PiggyBankIcon,
    StarIcon,
    WalletIcon,
} from '@trezor/icons';

import { NORTH_STAR_EASING } from '../layout/northStarLayoutConstants';
import { type MultichainAccountIcon } from '../multichainAccounts/multichainAccountTypes';

export const MULTICHAIN_ACCOUNT_ICON_COMPONENTS: Record<MultichainAccountIcon, IconComponent> = {
    wallet: WalletIcon,
    piggyBank: PiggyBankIcon,
    chartLine: ChartLineIcon,
    briefcase: BriefcaseIcon,
    house: HouseIcon,
    gift: GiftIcon,
    star: StarIcon,
    lock: LockIcon,
};

const Tile = styled.span<{ $size: number; $colour: string }>`
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    width: ${({ $size }) => $size}px;
    height: ${({ $size }) => $size}px;
    border-radius: ${({ $size }) => Math.round($size * 0.3)}px;
    background: ${({ $colour }) => $colour};

    @media (prefers-reduced-motion: no-preference) {
        transition:
            width 260ms ${NORTH_STAR_EASING},
            height 260ms ${NORTH_STAR_EASING},
            border-radius 260ms ${NORTH_STAR_EASING};
    }
`;

type MultichainAccountTileProps = {
    icon: MultichainAccountIcon;
    colour: string;
    size?: number;
};

/** The coloured tile with a white icon that stands for a multi-chain account. */
export const MultichainAccountTile = ({ icon, colour, size = 40 }: MultichainAccountTileProps) => (
    <Tile $size={size} $colour={colour} aria-hidden>
        <Icon
            as={MULTICHAIN_ACCOUNT_ICON_COMPONENTS[icon]}
            size={Math.round(size * 0.5)}
            color="contentOnDarkPrimary"
        />
    </Tile>
);
