import { AssetSymbol } from '@suite/assets';
import { Translation, type TranslationKey } from '@suite/intl';
import { EarnFlow, type StakeModalFlow } from '@suite-common/suite-types/src/staking';
import {
    hasCardanoLiveVoteDelegation,
    isCardanoStakedWithFiveBinaries,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { isStakingNetworkType } from '@suite-common/wallet-utils';
import { Banner } from '@trezor/components';
import { FileFilledIcon, LockFilledIcon, ShieldWarningFilledIcon } from '@trezor/icons';
import { exhaustive } from '@trezor/type-utils';

interface StakingProviderConsentBannersProps {
    account: Account;
    flow: StakeModalFlow;
    providerName: string;
}

export const StakingProviderConsentBanners = ({
    account,
    flow,
    providerName,
}: StakingProviderConsentBannersProps) => {
    const { networkType } = account;
    const displaySymbol = <AssetSymbol networkSymbol={account.symbol} />;

    if (!isStakingNetworkType(networkType)) return null;

    switch (networkType) {
        case 'ethereum':
            return (
                <>
                    <Banner
                        icon={FileFilledIcon}
                        intent="info"
                        description={
                            <Translation
                                id="TR_EARN_STAKING_BY_STAKING_YOU_CAN_EARN_REWARDS"
                                values={{ displaySymbol }}
                            />
                        }
                    />
                    <Banner
                        icon={LockFilledIcon}
                        intent="info"
                        description={
                            <Translation
                                id="TR_EARN_STAKING_PRIVATE_KEYS"
                                values={{ providerName }}
                            />
                        }
                    />
                    <Banner
                        icon={ShieldWarningFilledIcon}
                        intent="info"
                        description={
                            <Translation
                                id="TR_EARN_STAKING_ETH_SMART_CONTRACT_RISKS"
                                values={{ displaySymbol, providerName }}
                            />
                        }
                    />
                </>
            );
        case 'cardano': {
            const keepsCurrentVote =
                !isCardanoStakedWithFiveBinaries(account) && hasCardanoLiveVoteDelegation(account);
            let votingMessage: TranslationKey = 'TR_EARN_STAKING_ADA_STAKE_STAYS_IN_WALLET';
            if (flow === EarnFlow.UpdateProvider) {
                votingMessage = keepsCurrentVote
                    ? 'TR_EARN_STAKING_ADA_UPDATE_KEEP_CURRENT_VOTE'
                    : 'TR_EARN_STAKING_ADA_UPDATE_ABSTAIN';
            }

            return (
                <>
                    <Banner
                        icon={FileFilledIcon}
                        intent="info"
                        description={
                            <Translation
                                id="TR_EARN_STAKING_BY_STAKING_YOU_CAN_EARN_REWARDS"
                                values={{
                                    displaySymbol,
                                    t: text => <strong>{text}</strong>,
                                }}
                            />
                        }
                    />
                    <Banner
                        icon={ShieldWarningFilledIcon}
                        intent="info"
                        description={<Translation id={votingMessage} values={{ displaySymbol }} />}
                    />
                </>
            );
        }
        case 'solana':
            return (
                <>
                    <Banner
                        icon={FileFilledIcon}
                        intent="info"
                        description={
                            <Translation
                                id="TR_EARN_STAKING_BY_STAKING_YOU_CAN_EARN_REWARDS"
                                values={{
                                    displaySymbol,
                                    t: text => <strong>{text}</strong>,
                                }}
                            />
                        }
                    />
                    <Banner
                        icon={ShieldWarningFilledIcon}
                        intent="info"
                        description={
                            <Translation
                                id="TR_EARN_STAKING_SOL_DELEGATE_TO_VALIDATOR"
                                values={{ displaySymbol, providerName }}
                            />
                        }
                    />
                </>
            );
        case 'tron':
            return null;
        default:
            return exhaustive(networkType);
    }
};
