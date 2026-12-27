import { HStack, Switch, Text } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

type EarnMaxSwitchProps = {
    isChecked: boolean;
    onChange: (value: boolean) => void;
    isDisabled?: boolean;
    testID?: string;
};

export const EarnMaxSwitch = ({ isChecked, onChange, isDisabled, testID }: EarnMaxSwitchProps) => (
    <HStack alignItems="center" spacing="sp8">
        <Text variant="body-sm">
            <Translation id="generic.buttons.max" />
        </Text>
        <Switch isChecked={isChecked} onChange={onChange} isDisabled={isDisabled} testID={testID} />
    </HStack>
);
