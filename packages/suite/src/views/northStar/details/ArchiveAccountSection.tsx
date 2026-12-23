import { useState } from 'react';

import { Translation } from '@suite/intl';
import { Button, Column, Paragraph, Row } from '@trezor/components';

import { DetailsSection } from './DetailsSection';
import { useDetailsToast } from './useDetailsToast';
import { useUpdateMultichainAccount } from './useUpdateMultichainAccount';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

type ArchiveAccountSectionProps = {
    multichainAccountId: MultichainAccountId;
    /** The first account is the one every wallet has, so it cannot be archived. */
    isMainAccount: boolean;
    onArchived: () => void;
};

export const ArchiveAccountSection = ({
    multichainAccountId,
    isMainAccount,
    onArchived,
}: ArchiveAccountSectionProps) => {
    const [isConfirming, setIsConfirming] = useState(false);
    const updateMultichainAccount = useUpdateMultichainAccount(multichainAccountId);
    const showToast = useDetailsToast();

    const archive = () => {
        updateMultichainAccount({ isArchived: true });
        showToast('TR_NS_ACCOUNT_ARCHIVED');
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
            <Column gap={12} alignItems="flex-start">
                <Paragraph typographyStyle="body-sm" color="contentSecondary">
                    <Translation
                        id={isConfirming ? 'TR_NS_ARCHIVE_CONFIRM' : 'TR_NS_ARCHIVE_DESCRIPTION'}
                    />
                </Paragraph>
                {isConfirming ? (
                    <Row gap={8}>
                        <Button
                            size="small"
                            intent="neutral"
                            priority="secondary"
                            onClick={() => setIsConfirming(false)}
                        >
                            <Translation id="TR_NS_CANCEL" />
                        </Button>
                        <Button
                            size="small"
                            intent="critical"
                            onClick={archive}
                            data-testid="@north-star/account-details/archive/confirm"
                        >
                            <Translation id="TR_NS_ARCHIVE_ACCOUNT" />
                        </Button>
                    </Row>
                ) : (
                    <Button
                        size="small"
                        intent="neutral"
                        priority="secondary"
                        onClick={() => setIsConfirming(true)}
                        data-testid="@north-star/account-details/archive/start"
                    >
                        <Translation id="TR_NS_ARCHIVE_ACCOUNT" />
                    </Button>
                )}
            </Column>
        </DetailsSection>
    );
};
