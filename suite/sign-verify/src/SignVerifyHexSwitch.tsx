import { type Control, type FieldValues, useController } from 'react-hook-form';

import { Translation } from '@suite/intl';
import { Switch } from '@trezor/components';

type SignVerifyHexSwitchProps = {
    control: Control<FieldValues>;
    name: string;
    onChange: () => void;
};

export const SignVerifyHexSwitch = ({ control, name, onChange }: SignVerifyHexSwitchProps) => {
    const { field } = useController({ control, name });

    return (
        <Switch
            label={<Translation id="TR_HEX_FORMAT" />}
            labelPosition="start"
            isChecked={field.value}
            onChange={isHex => {
                field.onChange(isHex);
                onChange();
            }}
        />
    );
};
