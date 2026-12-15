import { useDevice } from '@suite/device';
import { openGithubIssue } from '@suite/github';
import { type DeviceKey } from '@suite-common/suite-types';
import { SectionItem } from '@trezor/product-components';

import { useSelector } from '#src/hooks/suite/useSelector';
import { selectActiveTransports } from '#src/selectors/suite/suiteSelectors';

type GithubIssueProps = {
    deviceKey: DeviceKey | undefined;
};

export const GithubIssue = ({ deviceKey }: GithubIssueProps) => {
    const transports = useSelector(selectActiveTransports);
    const { device } = useDevice(deviceKey);

    const handleClick = () => openGithubIssue({ device, transports });

    return (
        <SectionItem
            title="Open issue on Github"
            description="Open issue on Github with pre-filled details. Do not use with sensitive data!"
            actions={
                <SectionItem.Button intent="brand" onClick={handleClick}>
                    Open issue
                </SectionItem.Button>
            }
        />
    );
};
