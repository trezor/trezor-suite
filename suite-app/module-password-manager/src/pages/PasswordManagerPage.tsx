import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { BasicName, PageHeader, PasswordManager, useLayout, useSelector } from '@trezor/suite';

export const PasswordManagerPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    useLayout(
        'Password manager',
        <PageHeader>
            <BasicName>
                <Translation id="TR_PASSWORD_MANAGER" />
            </BasicName>
        </PageHeader>,
    );

    return <PasswordManager deviceKey={selectedDeviceKey} />;
};
