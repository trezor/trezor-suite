import { useSelector } from 'react-redux';

import styled from 'styled-components';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type PasswordEntry as PasswordEntryType } from '@suite-common/metadata-types';
import { type DeviceKey } from '@suite-common/suite-types';
import { Row, Text } from '@trezor/components';

import { AddEntryButton } from './AddEntryButton';
import { EntryForm } from './EntryForm';
import {
    PasswordEntryCol,
    PasswordEntry as PasswordEntryComponent,
    PasswordEntryRow,
} from './PasswordEntry';

const Wrapper = styled.div`
    display: flex;
    flex-direction: column;
    width: 100%;
    flex: 1;
`;

const PasswordEntryHeaderCol = styled(PasswordEntryCol)`
    font-weight: 600;
    text-decoration: underline;
`;

interface PasswordsListProps {
    deviceKey: DeviceKey | undefined;
    isSomeTagSelected: boolean;
    entriesByTag: Record<number, PasswordEntryType>;
    entries: Record<number, PasswordEntryType>;
    savePasswords: (nextId: number, entry: PasswordEntryType) => void;
    setFormActive: (entry: number | null) => void;
    formActive: number | null;
    fileName: string;
    nextId: number;
}

export const PasswordsList = ({
    deviceKey,
    isSomeTagSelected,
    entriesByTag,
    entries,
    savePasswords,
    setFormActive,
    formActive,
    fileName,
    nextId,
}: PasswordsListProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));

    return (
        <Wrapper>
            <PasswordEntryRow>
                <PasswordEntryHeaderCol>item/url</PasswordEntryHeaderCol>
                <PasswordEntryHeaderCol>username</PasswordEntryHeaderCol>
                <PasswordEntryHeaderCol>secret note</PasswordEntryHeaderCol>
                <PasswordEntryHeaderCol>password</PasswordEntryHeaderCol>
                <PasswordEntryHeaderCol></PasswordEntryHeaderCol>
            </PasswordEntryRow>

            {(isSomeTagSelected
                ? [...Object.entries(entriesByTag)]
                : [...Object.entries(entries)]
            ).map(([key, entry]) => (
                <PasswordEntryComponent
                    {...entry}
                    deviceKey={deviceKey}
                    devicePath={device!.path}
                    key={key}
                    index={Number(key)}
                    onEncrypted={entry => {
                        savePasswords(Number(key), entry);
                        setFormActive(null);
                    }}
                    formActive={formActive}
                    setFormActive={setFormActive}
                />
            ))}
            {!Object.entries(entries).length && (
                <Row>
                    <Text>No passwords found in file ${fileName}</Text>
                </Row>
            )}
            {formActive === nextId && (
                <EntryForm
                    deviceKey={deviceKey}
                    cancel={() => setFormActive(null)}
                    onEncrypted={entry => {
                        savePasswords(nextId, entry);
                        setFormActive(null);
                    }}
                />
            )}

            {formActive === null && <AddEntryButton onClick={() => setFormActive(nextId)} />}
        </Wrapper>
    );
};
