import { FormattedDate, type FormattedDateProps } from '@suite/intl';
import { InfoSegments } from '@trezor/components';

export const FormattedDateWithBullet = ({ ...props }: FormattedDateProps) => (
    <InfoSegments>
        <FormattedDate date {...props} />
        <FormattedDate time {...props} />
    </InfoSegments>
);
