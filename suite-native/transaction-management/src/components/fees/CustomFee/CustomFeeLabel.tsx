import { type NetworkType } from '@suite-common/wallet-config';
import { getFeeUnits } from '@suite-common/wallet-utils';
import { Text } from '@suite-native/atoms';
import { useFormContext, useWatch } from '@suite-native/forms';
import { Translation } from '@suite-native/intl';

import { type FeesFormValues } from '../../../feesFormSchema';

type CustomFeeLabelProps = {
    networkType: NetworkType;
};

export const CustomFeeLabel = ({ networkType }: CustomFeeLabelProps) => {
    const feeUnits = getFeeUnits(networkType);

    const { control } = useFormContext<FeesFormValues>();
    const customFeePerUnit = useWatch({ control, name: 'customFeePerUnit' });

    const value = Number(customFeePerUnit);
    const formattedFeePerUnit = `${networkType === 'ethereum' ? value.toFixed(2) : value} ${feeUnits}`;

    return (
        <Text variant="body-md-strong">
            <Translation id="transactionManagement.fees.custom.card.label" />
            {' • '}
            <Text color="contentSecondary">{formattedFeePerUnit}</Text>
        </Text>
    );
};
