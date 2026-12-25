import { type ReactNode } from 'react';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { type StakingNetworkType } from '@suite-common/earn-staking-common';
import { type IconComponent, Tooltip } from '@trezor/components';
import {
    EverstakeLogoIcon,
    HandCoinsIcon,
    LightningIcon,
    LockLaminatedOpenIcon,
    PiggyBankIcon,
    SnowflakeIcon,
    WalletIcon,
} from '@trezor/icons';

import { useFormatApy } from '#src/hooks/earn/useFormatApy';

import { type EmptyStakingCardData, useEmptyStakingCardData } from './useEmptyStakingCardData';
import { useStakingPositionDetail } from '../useStakingPositionDetail';

type NetworkVariant = 'default' | 'cardano' | 'tron';

const getNetworkVariant = (networkType: StakingNetworkType): NetworkVariant => {
    if (networkType === 'tron') return 'tron';
    if (networkType === 'cardano') return 'cardano';

    return 'default';
};

export interface EmptyStakingCardContentFeature {
    id: number;
    title: ReactNode;
    text: ReactNode;
    icon: IconComponent;
}

export interface EmptyStakingCardContent {
    title: ReactNode;
    text: ReactNode;
    features: EmptyStakingCardContentFeature[];
}

interface GetNetworkContentProps {
    data: EmptyStakingCardData;
    formatApyValue: ReturnType<typeof useFormatApy>;
}

const getApyAbbreviation = (text: ReactNode) => (
    <Tooltip display="inline-flex" as="span" content={<Translation id="TR_STAKE_APY_DESC" />}>
        <abbr>{text}</abbr>
    </Tooltip>
);

const getTronContent = ({
    data,
    formatApyValue,
}: GetNetworkContentProps): EmptyStakingCardContent => {
    const { displaySymbol, rate } = data;

    const title = (
        <Translation
            id="TR_STAKING_BANNER_DETAIL_TITLE_APR"
            values={{ apr: formatApyValue(rate), displaySymbol }}
        />
    );

    const text = <Translation id="TR_STAKING_CARD_TEXT_TRON" />;

    const features = [
        {
            id: 0,
            icon: LightningIcon,
            title: <Translation id="TR_STAKING_CARD_GET_RESOURCES_TITLE" />,
            text: <Translation id="TR_STAKING_CARD_GET_RESOURCES_TEXT" />,
        },
        {
            id: 1,
            icon: SnowflakeIcon,
            title: <Translation id="TR_STAKING_CARD_FREEZE_AND_VOTE_TITLE" />,
            text: <Translation id="TR_STAKING_CARD_FREEZE_AND_VOTE_TEXT" />,
        },
        {
            id: 2,
            icon: LockLaminatedOpenIcon,
            title: <Translation id="TR_STAKING_CARD_UNSTAKE_ANYTIME_TITLE" />,
            text: <Translation id="TR_STAKING_CARD_UNSTAKE_ANYTIME_TEXT" />,
        },
    ];

    return { title, text, features };
};

const getCardanoContent = ({
    data,
    formatApyValue,
}: GetNetworkContentProps): EmptyStakingCardContent => {
    const { displaySymbol, rate, hasEnoughBalance, hasPotentialRewards, potentialRewards } = data;

    const title = (
        <Translation
            id="TR_STAKING_BANNER_DETAIL_TITLE"
            values={{ apy: formatApyValue(rate), displaySymbol }}
        />
    );

    const text =
        !hasEnoughBalance || !hasPotentialRewards ? (
            <Translation id="TR_STAKING_CARD_TEXT_EMPTY_FUNDS_STAY" values={{ displaySymbol }} />
        ) : (
            <Translation
                id="TR_STAKING_CARD_TEXT_FUNDS_STAY"
                values={{
                    potentialRewards: <HiddenPlaceholder value={potentialRewards} />,
                    displaySymbol,
                }}
            />
        );

    const features = [
        {
            id: 0,
            icon: PiggyBankIcon,
            title: <Translation id="TR_STAKING_CARD_KEEP_EARNING_TITLE" />,
            text: (
                <Translation
                    id="TR_STAKING_CARD_KEEP_EARNING_CARDANO_TEXT"
                    values={{ t: getApyAbbreviation, networkDisplaySymbol: displaySymbol }}
                />
            ),
        },
        {
            id: 1,
            icon: WalletIcon,
            title: <Translation id="TR_STAKE_USE_ANYTIME" />,
            text: (
                <Translation
                    id="TR_STAKE_SEND_SWAP_SPEND_ANYTIME"
                    values={{ symbol: displaySymbol }}
                />
            ),
        },
        {
            id: 2,
            icon: HandCoinsIcon,
            title: <Translation id="TR_STAKING_CARD_RESTAKE_TITLE" />,
            text: <Translation id="TR_STAKING_CARD_RESTAKE_TEXT" />,
        },
    ];

    return { title, text, features };
};

const getDefaultContent = ({
    data,
    formatApyValue,
}: GetNetworkContentProps): EmptyStakingCardContent => {
    const { displaySymbol, rate } = data;

    const title = (
        <Translation
            id="TR_STAKING_BANNER_DETAIL_TITLE"
            values={{ apy: formatApyValue(rate), displaySymbol }}
        />
    );

    const text = <Translation id="TR_STAKING_CARD_TEXT_EMPTY" values={{ displaySymbol }} />;

    const features = [
        {
            id: 0,
            icon: PiggyBankIcon,
            title: <Translation id="TR_STAKING_CARD_KEEP_EARNING_TITLE" />,
            text: (
                <Translation
                    id="TR_STAKING_CARD_KEEP_EARNING_TEXT"
                    values={{ t: getApyAbbreviation, networkDisplaySymbol: displaySymbol }}
                />
            ),
        },
        {
            id: 1,
            icon: LockLaminatedOpenIcon,
            title: <Translation id="TR_STAKING_CARD_LOCK_IN_TITLE" />,
            text: (
                <Translation id="TR_STAKING_CARD_LOCK_IN_TEXT" values={{ symbol: displaySymbol }} />
            ),
        },
        {
            id: 2,
            icon: EverstakeLogoIcon,
            title: <Translation id="TR_STAKING_CARD_RESTAKE_TITLE" />,
            text: <Translation id="TR_STAKING_CARD_RESTAKE_TEXT" />,
        },
    ];

    return { title, text, features };
};

export const useEmptyStakingCardContent = (): EmptyStakingCardContent => {
    const { descriptor } = useStakingPositionDetail();
    const data = useEmptyStakingCardData();
    const formatApyValue = useFormatApy();

    switch (getNetworkVariant(descriptor.networkType)) {
        case 'tron':
            return getTronContent({ data, formatApyValue });
        case 'cardano':
            return getCardanoContent({ data, formatApyValue });
        case 'default':
            return getDefaultContent({ data, formatApyValue });
    }
};
