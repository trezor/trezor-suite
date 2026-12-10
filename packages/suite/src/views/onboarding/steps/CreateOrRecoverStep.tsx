import { Translation } from '@suite/intl';
import { OnboardingCard } from '@suite/onboarding-components';
import { Box, Button, Card, Column, Grid, H3, Paragraph } from '@trezor/components';
import { WalletIcon } from '@trezor/icons';

import * as STEP from '#src/constants/onboarding/steps';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useOnboarding } from '#src/hooks/suite/useOnboarding';

const walletOptions = [
    {
        path: STEP.PATH_CREATE,
        title: 'TR_ONBOARDING_NEW_WALLET',
        description: 'TR_ONBOARDING_NEW_WALLET_DESCRIPTION',
        buttonLabel: 'TR_CREATE_WALLET',
        intent: 'brand',
        priority: 'primary',
        testId: '@onboarding/path-create-button',
    },
    {
        path: STEP.PATH_RECOVERY,
        title: 'TR_ONBOARDING_EXISTING_WALLET',
        description: 'TR_ONBOARDING_EXISTING_WALLET_DESCRIPTION',
        buttonLabel: 'TR_RECOVER_WALLET',
        intent: 'neutral',
        priority: 'secondary',
        testId: '@onboarding/path-recovery-button',
    },
] as const;

export const CreateOrRecoverStep = () => {
    const { goToNextStep, addPath, updateAnalytics } = useOnboarding();
    const { isBelowTablet } = useLayoutSize();

    return (
        <Box padding={{ top: isBelowTablet ? 0 : 32 }}>
            <OnboardingCard
                icon={WalletIcon}
                heading={<Translation id="TR_ONBOARDING_WALLET_SETUP" />}
                description={<Translation id="TR_ONBOARDING_WALLET_SETUP_DESCRIPTION" />}
            >
                <Grid gap={24} columns={isBelowTablet ? 1 : 2} forceEqualColumns>
                    {walletOptions.map(option => (
                        <Card key={option.path} type="contrast" paddingType="none">
                            <Column
                                padding={16}
                                gap={16}
                                height="100%"
                                justifyContent="space-between"
                            >
                                <Column gap={4}>
                                    <H3>
                                        <Translation id={option.title} />
                                    </H3>
                                    <Paragraph
                                        typographyStyle="body-md"
                                        intent="neutral"
                                        priority="secondary"
                                    >
                                        <Translation id={option.description} />
                                    </Paragraph>
                                </Column>
                                <Button
                                    width="100%"
                                    intent={option.intent}
                                    priority={option.priority}
                                    data-testid={option.testId}
                                    onClick={() => {
                                        addPath(option.path);
                                        goToNextStep();
                                        updateAnalytics({ seed: option.path });
                                    }}
                                >
                                    <Translation id={option.buttonLabel} />
                                </Button>
                            </Column>
                        </Card>
                    ))}
                </Grid>
            </OnboardingCard>
        </Box>
    );
};
