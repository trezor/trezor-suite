import {
    Button,
    ButtonGroup,
    type ButtonVariant,
    ButtonVariantOverrideContext,
    Card,
    Column,
    H3,
    IconButton,
    TextButton,
} from '@trezor/components';
import {
    ArrowLineDownIcon,
    ArrowLineUpIcon,
    CopyIcon,
    DotsThreeIcon,
    GearSixIcon,
    PlusIcon,
    QrCodeIcon,
} from '@trezor/icons';

import { ButtonExampleSection } from './ButtonExampleSection';

const variantTitles: Record<ButtonVariant, string> = {
    current: 'Current (production)',
    new: 'New (prototype)',
};

type ButtonExamplesProps = {
    variant: ButtonVariant;
};

export const ButtonExamples = ({ variant }: ButtonExamplesProps) => (
    <ButtonVariantOverrideContext.Provider value={variant}>
        <Card data-testid={`@prototype/button-examples/${variant}`}>
            <Column gap={24} alignItems="stretch">
                <H3>{variantTitles[variant]}</H3>

                <ButtonExampleSection
                    title="Default intent (brand)"
                    description="Buttons with no intent, or intent brand, switch to explore."
                >
                    <Button size="large">Continue</Button>
                    <Button size="large" priority="secondary">
                        Cancel
                    </Button>
                    <Button>Confirm</Button>
                    <Button priority="secondary">Back</Button>
                    <Button size="small">Save</Button>
                    <Button size="small" priority="secondary">
                        Edit
                    </Button>
                </ButtonExampleSection>

                <ButtonExampleSection
                    title="Short labels"
                    description="The 150px minimum width shows most on one-word labels."
                >
                    <Button>OK</Button>
                    <Button priority="secondary">No</Button>
                    <Button iconLeft={ArrowLineDownIcon}>Buy</Button>
                    <Button iconLeft={ArrowLineUpIcon} priority="secondary">
                        Send
                    </Button>
                    <Button size="small" iconLeft={PlusIcon}>
                        Add
                    </Button>
                </ButtonExampleSection>

                <ButtonExampleSection
                    title="Long labels"
                    description="Labels already wider than 150px look the same."
                >
                    <Button iconLeft={QrCodeIcon}>Show receive address</Button>
                    <Button priority="secondary">Check backup on device</Button>
                </ButtonExampleSection>

                <ButtonExampleSection
                    title="Other intents"
                    description="Only brand changes; the other intents keep their colours."
                >
                    <Button intent="neutral">Neutral</Button>
                    <Button intent="info">Info</Button>
                    <Button intent="warning">Warning</Button>
                    <Button intent="critical">Critical</Button>
                    <Button intent="explore">Explore</Button>
                </ButtonExampleSection>

                <ButtonExampleSection title="States">
                    <Button isDisabled>Disabled</Button>
                    <Button isLoading>Loading</Button>
                    <Button href="https://trezor.io">Link</Button>
                </ButtonExampleSection>

                <ButtonExampleSection
                    title="Icon buttons"
                    description="No minimum width, so they stay square; brand switches to explore."
                >
                    <IconButton icon={GearSixIcon} tooltip={{ content: 'Settings' }} />
                    <IconButton
                        icon={CopyIcon}
                        priority="secondary"
                        tooltip={{ content: 'Copy' }}
                    />
                    <IconButton
                        icon={DotsThreeIcon}
                        size="small"
                        priority="secondary"
                        tooltip={{ content: 'More' }}
                    />
                </ButtonExampleSection>

                <ButtonExampleSection title="Text buttons" description="Brand switches to explore.">
                    <TextButton>Learn more</TextButton>
                    <TextButton size="small" iconLeft={PlusIcon}>
                        Add account
                    </TextButton>
                </ButtonExampleSection>

                <ButtonExampleSection title="Button group">
                    <ButtonGroup priority="secondary">
                        <Button>Day</Button>
                        <Button>Week</Button>
                        <Button>Month</Button>
                    </ButtonGroup>
                </ButtonExampleSection>
            </Column>
        </Card>
    </ButtonVariantOverrideContext.Provider>
);
