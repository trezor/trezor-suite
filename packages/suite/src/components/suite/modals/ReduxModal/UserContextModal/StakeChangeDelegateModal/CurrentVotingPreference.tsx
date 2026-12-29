import { Translation } from '@suite/intl';
import { getCardanoAccountDrepId, getCardanoCurrentVotingOption } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Card, Column, IconCircle, Row, Text } from '@trezor/components';
import { CheckCircleIcon } from '@trezor/icons';

type CurrentVotingPreferenceProps = {
    account: Account;
};

export const CurrentVotingPreference = ({ account }: CurrentVotingPreferenceProps) => {
    if (account.networkType !== 'cardano') return null;

    const currentDrepId = getCardanoAccountDrepId(account);
    const currentVotingOption = getCardanoCurrentVotingOption(account);

    const getCurrentPreferenceLabel = () => {
        switch (currentVotingOption?.type) {
            case undefined:
                return <Translation id="TR_EARN_STAKING_ADA_NONE" />;
            case 'abstain':
                return <Translation id="TR_EARN_STAKING_ADA_VOTE_ABSTAIN" />;
            case 'no_confidence':
                return <Translation id="TR_EARN_STAKING_ADA_VOTE_NO_CONFIDENCE" />;
            case 'everstake':
                return 'Everstake';
            default:
                return <Translation id="TR_EARN_STAKING_ADA_PROVIDER_UNKNOWN" />;
        }
    };

    return (
        <Card>
            <Row gap={20} justifyContent="space-between">
                <Column gap={2}>
                    <Text intent="neutral" priority="secondary" typographyStyle="body-sm">
                        <Translation id="TR_EARN_STAKING_ADA_CURRENT_PREFERENCE" />
                    </Text>
                    <Text typographyStyle="body-md-strong">{getCurrentPreferenceLabel()}</Text>
                    {!!currentDrepId && (
                        <Text
                            intent="neutral"
                            priority="secondary"
                            typographyStyle="body-sm"
                            isMonospaced
                            wordBreak="break-all"
                        >
                            {currentDrepId}
                        </Text>
                    )}
                </Column>
                <IconCircle icon={CheckCircleIcon} intent="brand" size={40} />
            </Row>
        </Card>
    );
};
