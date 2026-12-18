import { type MouseEvent, useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';

import { Translation } from '@suite/intl';
import { Button, Column, Input, Row, Switch } from '@trezor/components';

import { type ReceiveExternalAddressFormValues } from './receiveExternalAddressSchema';
import { useReceiveContext } from '../ReceiveContext/receiveContext';

type ReceiveExtraFieldProps = {
    isDefaultEnabled: boolean;
};

export const ReceiveExtraField = ({ isDefaultEnabled }: ReceiveExtraFieldProps) => {
    const [isEnabled, setIsEnabled] = useState(isDefaultEnabled);

    const { control, setValue } = useFormContext<ReceiveExternalAddressFormValues>();
    const { openDestinationTagGuide } = useReceiveContext();

    const handleToggle = (isChecked: boolean) => {
        setIsEnabled(isChecked);
        setValue('extraField', '', { shouldValidate: true });
    };

    const handleOpenGuide = (event: MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        openDestinationTagGuide();
    };

    return (
        <Column gap={16}>
            <Row justifyContent="space-between">
                <Switch
                    data-testid="@trading/extra-field-switch"
                    isChecked={isEnabled}
                    onChange={handleToggle}
                    label={<Translation id="DESTINATION_TAG_SWITCH" />}
                />
                <Button
                    intent="neutral"
                    priority="secondary"
                    type="button"
                    size="small"
                    onClick={handleOpenGuide}
                >
                    <Translation id="DESTINATION_TAG_GUIDE_LINK" />
                </Button>
            </Row>

            {isEnabled && (
                <Controller
                    name="extraField"
                    control={control}
                    render={({ field, fieldState: { error } }) => (
                        <Input
                            {...field}
                            data-testid="@trading/extra-field-input"
                            label={<Translation id="DESTINATION_TAG" />}
                            hasError={!!error}
                            bottomText={error?.message || null}
                        />
                    )}
                />
            )}
        </Column>
    );
};
