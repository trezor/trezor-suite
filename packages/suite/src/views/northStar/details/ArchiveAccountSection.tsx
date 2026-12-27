import { useState } from 'react';

import { Translation } from '@suite/intl';
import { Button, Column, Paragraph } from '@trezor/components';

import { DetailsConfirmStep } from './DetailsConfirmStep';
import { DetailsSection } from './DetailsSection';
import { useDetailsToast } from './useDetailsToast';
import { useStepFocus } from './useStepFocus';
import { useUpdateMultichainAccount } from './useUpdateMultichainAccount';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

type ArchiveAccountSectionProps = {
    multichainAccountId: MultichainAccountId;
    accountIndex: number;
    /** The first account is the one every wallet has, so it cannot be archived. */
    isMainAccount: boolean;
    onArchived: () => void;
};

export const ArchiveAccountSection = ({
    multichainAccountId,
    accountIndex,
    isMainAccount,
    onArchived,
}: ArchiveAccountSectionProps) => {
    const [isConfirming, setIsConfirming] = useState(false);
    const updateMultichainAccount = useUpdateMultichainAccount(multichainAccountId);
    const showToast = useDetailsToast();
    const stepRef = useStepFocus(isConfirming ? 'confirming' : 'idle');

    const archive = () => {
        updateMultichainAccount({ isArchived: true });
        showToast('TR_NS_ACCOUNT_ARCHIVED', { kind: 'unarchive-multichain-account', accountIndex });
        onArchived();
    };

    if (isMainAccount) {
        return (
            <DetailsSection title={<Translation id="TR_NS_ARCHIVE_ACCOUNT" />}>
                <Paragraph typographyStyle="body-sm" color="contentSecondary">
                    <Translation id="TR_NS_MAIN_CANNOT_BE_ARCHIVED" />
                </Paragraph>
            </DetailsSection>
        );
    }

    return (
        <DetailsSection
            title={<Translation id="TR_NS_ARCHIVE_ACCOUNT" />}
            data-testid="@north-star/account-details/archive"
        >
            <div ref={stepRef}>
                {isConfirming ? (
                    <DetailsConfirmStep
                        question={<Translation id="TR_NS_ARCHIVE_CONFIRM" />}
                        confirmLabel={<Translation id="TR_NS_ARCHIVE_ACCOUNT" />}
                        onConfirm={archive}
                        onCancel={() => setIsConfirming(false)}
                        data-testid="@north-star/account-details/archive/confirm"
                    />
                ) : (
                    <Column gap={12} alignItems="flex-start">
                        <Paragraph typographyStyle="body-sm" color="contentSecondary">
                            <Translation id="TR_NS_ARCHIVE_DESCRIPTION" />
                        </Paragraph>
                        <Button
                            size="small"
                            intent="neutral"
                            priority="secondary"
                            onClick={() => setIsConfirming(true)}
                            data-testid="@north-star/account-details/archive/start"
                        >
                            <Translation id="TR_NS_ARCHIVE_ACCOUNT" />
                        </Button>
                    </Column>
                )}
            </div>
        </DetailsSection>
    );
};
