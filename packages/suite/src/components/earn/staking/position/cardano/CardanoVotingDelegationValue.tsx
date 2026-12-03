import { type VotingDelegationOption } from '@suite-common/wallet-core';
import { Icon, Row, Text, Tooltip } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';

import { CardanoVotingDelegationName } from './CardanoVotingDelegationName';

type CardanoVotingDelegationValueProps = {
    votingOption: VotingDelegationOption | undefined;
    isChangeAvailable: boolean;
    votingMessageContent: string | null;
};

export const CardanoVotingDelegationValue = ({
    votingOption,
    isChangeAvailable,
    votingMessageContent,
}: CardanoVotingDelegationValueProps) => (
    <Tooltip content={isChangeAvailable ? null : votingMessageContent}>
        <Row alignItems="center" gap={8}>
            <Text typographyStyle="body-sm">
                <CardanoVotingDelegationName votingOption={votingOption} />
            </Text>

            {isChangeAvailable && (
                <Icon as={CaretRightIcon} size={20} intent="neutral" priority="secondary" />
            )}
        </Row>
    </Tooltip>
);
