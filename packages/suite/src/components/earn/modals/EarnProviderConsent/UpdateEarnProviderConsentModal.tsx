import { Translation } from '@suite/intl';
import {
    EarnFlow,
    type EarnProvider,
    type EarnYieldContext,
} from '@suite-common/suite-types/src/staking';
import { type Account } from '@suite-common/wallet-types';

import { EarnProviderConsentModalLayout } from './components/EarnProviderConsentModalLayout';
import { StakingProviderConsentBanners } from './components/StakingProviderConsentBanners';
import { useEarnProviderConsentActions } from './hooks/useEarnProviderConsentActions';
import { getEarnProviderName } from '../../utils/getEarnProviderName';

interface UpdateEarnProviderConsentModalProps {
    account: Account;
    onCancel: () => void;
    provider: EarnProvider;
    yieldContext?: EarnYieldContext;
}

export const UpdateEarnProviderConsentModal = ({
    account,
    onCancel,
    provider,
    yieldContext,
}: UpdateEarnProviderConsentModalProps) => {
    const { proceedToEarnFlow, onCancelClick } = useEarnProviderConsentActions({
        flow: EarnFlow.UpdateProvider,
        onCancel,
        provider,
        account,
        networkSymbol: account.symbol,
        yieldContext,
    });

    const providerName = getEarnProviderName(provider);

    return (
        <EarnProviderConsentModalLayout
            heading={<Translation id="TR_EARN_STAKING_ADA_UPDATE_PROVIDER" />}
            description={
                <Translation
                    id="TR_EARN_STAKING_YOUR_STAKED_FUNDS_MAINTAINED"
                    values={{ providerName }}
                />
            }
            banners={
                <StakingProviderConsentBanners
                    account={account}
                    providerName={providerName}
                    flow={EarnFlow.UpdateProvider}
                />
            }
            consentText={
                <Translation
                    id="TR_EARN_STAKING_CONSENT_TO_STAKING_WITH_PROVIDER"
                    values={{ providerName }}
                />
            }
            onConfirm={proceedToEarnFlow}
            onCancel={onCancelClick}
        />
    );
};
