import {
    NonEmptyTrimmedString100,
    NonEmptyTrimmedString1000,
    createIdFromString,
    createQueryBuilder,
} from '@evolu/common';

import { type SuiteSyncContact } from '@suite-common/suite-sync-storage';

import { ContactIdColumn } from './contactIdColumn';
import { ContactEvoluTable } from './contactTable';
import { testCreateRelay } from '../../mocks/testCreateRelay';
import { testCreateStorage, testWaitForRows } from '../../mocks/testCreateStorage';
import { Schema } from '../schema';

const CONTACT_ID = 'contact1lycg5qvjtrp3qjf5f7zl382j9x6nrjz9sdhenvyxq8c3808qxmusf0nngf';
const MAC = 'aa'.repeat(32);
const OTHER_MAC = 'bb'.repeat(32);

const allContactsQuery = createQueryBuilder(Schema)(db => db.selectFrom('contact').selectAll());

const hasName =
    (name: string | null) =>
    ([contact]: SuiteSyncContact[]) =>
        contact?.name === name;

describe(ContactEvoluTable.name, () => {
    it('does not deliver the initial rows after unsubscribe', async () => {
        await using suite = await testCreateStorage();
        const { contacts } = suite.storage.data;
        contacts.update({ contactId: CONTACT_ID, name: 'Bob', mac: MAC });
        const onChange = jest.fn();

        const unsubscribe = contacts.subscribe({ onChange });
        unsubscribe();
        await testWaitForRows(contacts, hasName('Bob'));

        expect(onChange).not.toHaveBeenCalled();
    });

    it('stores a contact with the kind of its authorization', async () => {
        await using suite = await testCreateStorage();
        const { contacts } = suite.storage.data;

        expect(contacts.update({ contactId: CONTACT_ID, name: 'Bob', mac: MAC }).success).toBe(
            true,
        );

        expect(await testWaitForRows(contacts, hasName('Bob'))).toEqual([
            {
                id: CONTACT_ID,
                contactId: CONTACT_ID,
                name: 'Bob',
                mac: MAC,
                authorizationKind: 'mac-v1',
            },
        ]);
    });

    it('erases the name and the MAC of a removed contact and adds it again to the same row', async () => {
        await using suite = await testCreateStorage();
        const { contacts } = suite.storage.data;
        contacts.update({ contactId: CONTACT_ID, name: 'Bob', mac: MAC });
        await testWaitForRows(contacts, hasName('Bob'));

        contacts.update({ contactId: CONTACT_ID, name: null, mac: MAC });

        await testWaitForRows(contacts, hasName(null));
        // The stored row, because the table would not offer a MAC that stayed behind.
        expect(await suite.evolu.loadQuery(allContactsQuery)).toEqual([
            expect.objectContaining({
                contactId: CONTACT_ID,
                name: null,
                mac: null,
                authorizationKind: null,
            }),
        ]);

        contacts.update({ contactId: CONTACT_ID, name: 'Robert', mac: OTHER_MAC });

        expect(await testWaitForRows(contacts, hasName('Robert'))).toEqual([
            expect.objectContaining({ mac: OTHER_MAC, authorizationKind: 'mac-v1' }),
        ]);
    });

    it.each([
        ['no contact ID', { name: 'Bob', mac: MAC }],
        [
            'another spelling of the contact ID',
            { contactId: CONTACT_ID.toUpperCase(), name: 'Bob', mac: MAC },
        ],
        ['an empty name', { contactId: CONTACT_ID, name: '', mac: MAC }],
        ['a name the MAC cannot match', { contactId: CONTACT_ID, name: ' Bob', mac: MAC }],
        ['a name without a word on its MAC', { contactId: CONTACT_ID, name: 'Bob' }],
    ])('refuses %s and keeps the values out of the error', async (_, contact) => {
        await using suite = await testCreateStorage();

        const result = suite.storage.data.contacts.update(contact);

        expect(result.success).toBe(false);
        expect(JSON.stringify(result)).not.toMatch(/bob|contact1/i);
    });

    // A newer Suite may authorize names in another way, and early development builds stored no kind.
    it.each([NonEmptyTrimmedString100.orThrow('ward-v1'), null])(
        'keeps a contact authorized as %s but does not offer its MAC',
        async authorizationKind => {
            await using suite = await testCreateStorage();
            suite.evolu.upsert('contact', {
                id: createIdFromString<'ContactEvoluId'>(CONTACT_ID),
                contactId: ContactIdColumn.orThrow(CONTACT_ID),
                name: NonEmptyTrimmedString1000.orThrow('Bob'),
                mac: NonEmptyTrimmedString1000.orThrow(MAC),
                authorizationKind,
            });

            const contacts = await testWaitForRows(suite.storage.data.contacts, hasName('Bob'));

            expect(contacts).toEqual([
                {
                    id: CONTACT_ID,
                    contactId: CONTACT_ID,
                    name: 'Bob',
                    mac: null,
                    authorizationKind,
                },
            ]);
        },
    );

    it('syncs adding, removing and adding again between two Suites', async () => {
        await using relay = await testCreateRelay();
        await using first = await testCreateStorage();
        await using second = await testCreateStorage();
        await first.storage.updateRelayUrl(relay.url);
        await second.storage.updateRelayUrl(relay.url);

        first.storage.data.contacts.update({ contactId: CONTACT_ID, name: 'Bob', mac: MAC });
        await testWaitForRows(second.storage.data.contacts, hasName('Bob'));

        second.storage.data.contacts.update({ contactId: CONTACT_ID, name: null });
        await testWaitForRows(first.storage.data.contacts, hasName(null));

        first.storage.data.contacts.update({ contactId: CONTACT_ID, name: 'Bob', mac: MAC });
        const contacts = await testWaitForRows(second.storage.data.contacts, hasName('Bob'));

        expect(contacts).toEqual([
            expect.objectContaining({ mac: MAC, authorizationKind: 'mac-v1' }),
        ]);
    });

    it('never pairs a name with the MAC of another when two Suites write at once', async () => {
        await using relay = await testCreateRelay();
        await using first = await testCreateStorage();
        await using second = await testCreateStorage();
        first.storage.data.contacts.update({ contactId: CONTACT_ID, name: 'Bob', mac: MAC });
        second.storage.data.contacts.update({
            contactId: CONTACT_ID,
            name: 'Robert',
            mac: OTHER_MAC,
        });
        await testWaitForRows(first.storage.data.contacts, hasName('Bob'));
        await testWaitForRows(second.storage.data.contacts, hasName('Robert'));

        await first.storage.updateRelayUrl(relay.url);
        await second.storage.updateRelayUrl(relay.url);

        // Either write may win. The Suite that lost gets the other's name.
        const winner = await Promise.race([
            testWaitForRows(first.storage.data.contacts, hasName('Robert')),
            testWaitForRows(second.storage.data.contacts, hasName('Bob')),
        ]);

        expect(winner).toEqual([
            expect.objectContaining(
                hasName('Bob')(winner)
                    ? { name: 'Bob', mac: MAC }
                    : { name: 'Robert', mac: OTHER_MAC },
            ),
        ]);
    });
});
