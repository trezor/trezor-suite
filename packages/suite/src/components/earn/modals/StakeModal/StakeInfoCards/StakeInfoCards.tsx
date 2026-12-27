import { Translation } from '@suite/intl';
import { useNetworkStakingRate } from '@suite-common/earn-staking';
import { type EarnFlow } from '@suite-common/suite-types/src/staking';
import { type Account } from '@suite-common/wallet-types';
import { CollapsibleBox, Column, H3 } from '@trezor/components';

import { EstimatedGains } from './EstimatedGains';
import { EarnStakingInfo } from '../../EarnInANutshell/components/EarnStakingInfo';

type StakeInfoCardsProps = {
    account: Account;
    flow: EarnFlow;
};

export const StakeInfoCards = ({ account, flow }: StakeInfoCardsProps) => {
    const { rate: apy } = useNetworkStakingRate({ networkSymbol: account.symbol });

    const cards = [
        {
            heading: <Translation id="TR_EARN_STAKING_ONCE_YOU_CONFIRM" />,
            content: <EarnStakingInfo account={account} flow={flow} />,
            defaultIsOpen: true,
            isVisible: true,
        },
        {
            heading: <Translation id="TR_EARN_STAKING_ESTIMATED_GAINS" />,
            content: <EstimatedGains />,
            defaultIsOpen: false,
            isVisible: apy !== null,
        },
    ];

    return (
        <Column gap={20} margin={{ bottom: 20 }}>
            {cards
                .filter(card => card.isVisible)
                .map((card, index) => (
                    <CollapsibleBox
                        heading={
                            <H3
                                typographyStyle="body-md-strong"
                                data-testid="@modal/staking/info-card-heading"
                            >
                                {card.heading}
                            </H3>
                        }
                        key={index}
                        hasDivider={false}
                        defaultIsOpen={card.defaultIsOpen}
                    >
                        {card.content}
                    </CollapsibleBox>
                ))}
        </Column>
    );
};
