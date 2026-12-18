import { BuyCountryField } from './BuyCountryField';
import { BuyCountrySubdivisionField } from './BuyCountrySubdivisionField';
import { BuyPaymentMethodField } from './BuyPaymentMethodField';
import { BuyProviderField } from './BuyProviderField';
import { BuyReceiveAccountField } from './BuyReceiveAccountField';
import { FormCard } from '../../../components/FormCard/FormCard';

export const BuyDetails = () => (
    <FormCard>
        <BuyReceiveAccountField />
        <BuyCountryField />
        <BuyCountrySubdivisionField />
        <BuyPaymentMethodField />
        <BuyProviderField />
    </FormCard>
);
