import { type CardanoVote } from '@suite-common/earn-staking-common';
import { Icon, Row, Text, Tooltip } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';

import { CardanoVotingDelegationName } from './CardanoVotingDelegationName';

type CardanoVotingDelegationValueProps = {
    vote: CardanoVote | null;
    isChangeAvailable: boolean;
    votingMessageContent: string | null;
};

export const CardanoVotingDelegationValue = ({
    vote,
    isChangeAvailable,
    votingMessageContent,
}: CardanoVotingDelegationValueProps) => (
    <Tooltip content={isChangeAvailable ? null : votingMessageContent}>
        <Row alignItems="center" gap={8}>
            <Text typographyStyle="body-sm">
                <CardanoVotingDelegationName vote={vote} />
            </Text>

            {isChangeAvailable && (
                <Icon as={CaretRightIcon} size={20} intent="neutral" priority="secondary" />
            )}
        </Row>
    </Tooltip>
);
