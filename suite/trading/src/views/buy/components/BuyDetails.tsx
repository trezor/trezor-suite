import { BuyCountryField } from './BuyCountryField';
import { BuyCountrySubdivisionField } from './BuyCountrySubdivisionField';
import { BuyPaymentMethodField } from './BuyPaymentMethodField';
import { BuyReceiveAccountField } from './BuyReceiveAccountField/BuyReceiveAccountField';
import { FormCard } from '../../../components/FormCard/FormCard';

export const BuyDetails = () => (
    <FormCard>
        <BuyReceiveAccountField />
        <BuyCountryField />
        <BuyCountrySubdivisionField />
        <BuyPaymentMethodField />
    </FormCard>
);
