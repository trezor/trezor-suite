import { createIdFromString } from '@evolu/common';

import {
    type SuiteSyncContactAddress,
    createSuiteSyncContactAddressId,
} from '@suite-common/suite-sync-storage';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { ContactAddressEvoluTable } from './contactAddressTable';
import { ContactIdColumn } from './contactIdColumn';
import { testCreateRelay } from '../../mocks/testCreateRelay';
import { testCreateStorage, testWaitForRows } from '../../mocks/testCreateStorage';

// Testnet and regtest share this address and its coin type.
const contactAddress = {
    contactId: 'contact1lycg5qvjtrp3qjf5f7zl382j9x6nrjz9sdhenvyxq8c3808qxmusf0nngf',
    networkSymbol: asNetworkSymbol('test'),
    slip44: 1,
    address: 'mvbu1Gdy8SUjTenqerxUaZyYjmveZvt33q',
    signature: 'cc'.repeat(64),
};
const { signature: _signature, ...addressWithoutSignature } = contactAddress;
const removal = { ...addressWithoutSignature, signature: null };
const payment = { ...addressWithoutSignature, isPaid: true };
const OTHER_SIGNATURE = 'dd'.repeat(64);
const OTHER_CONTACT_ID = 'contact1zwqhl9sqggqxrqrgmdhk8xqyxfwz3a6snwxvjhr0k8tsxxm8wqzqwvhn6z';

const hasCount = (count: number) => (rows: SuiteSyncContactAddress[]) => rows.length === count;
const isFirstPaid = ([row]: SuiteSyncContactAddress[]) => row?.isPaid === true;
const hasSignature =
    (signature: string | null) =>
    ([row]: SuiteSyncContactAddress[]) =>
        row?.signature === signature;

describe(ContactAddressEvoluTable.name, () => {
    it('does not deliver the initial rows after unsubscribe', async () => {
        await using suite = await testCreateStorage();
        const { contactAddresses } = suite.storage.data;
        contactAddresses.update(contactAddress);
        const onChange = jest.fn();

        const unsubscribe = contactAddresses.subscribe({ onChange });
        unsubscribe();
        await testWaitForRows(contactAddresses, hasCount(1));

        expect(onChange).not.toHaveBeenCalled();
    });

    it('stores an address with its network', async () => {
        await using suite = await testCreateStorage();
        const { contactAddresses } = suite.storage.data;

        expect(contactAddresses.update(contactAddress).success).toBe(true);

        expect(await testWaitForRows(contactAddresses, hasCount(1))).toEqual([
            {
                id: createSuiteSyncContactAddressId(contactAddress),
                ...contactAddress,
                isPaid: false,
            },
        ]);
    });

    it('keeps one address apart by network and by contact', async () => {
        await using suite = await testCreateStorage();
        const { contactAddresses } = suite.storage.data;

        contactAddresses.update(contactAddress);
        contactAddresses.update({ ...contactAddress, networkSymbol: asNetworkSymbol('regtest') });
        contactAddresses.update({ ...contactAddress, contactId: OTHER_CONTACT_ID });
        contactAddresses.update(contactAddress);

        const rows = await testWaitForRows(contactAddresses, hasCount(3));

        expect(rows.map(({ contactId, networkSymbol }) => [contactId, networkSymbol])).toEqual(
            expect.arrayContaining([
                [contactAddress.contactId, 'test'],
                [contactAddress.contactId, 'regtest'],
                [OTHER_CONTACT_ID, 'test'],
            ]),
        );
    });

    it('keeps a paid address paid when it is stored again', async () => {
        await using suite = await testCreateStorage();
        const { contactAddresses } = suite.storage.data;
        contactAddresses.update(contactAddress);
        contactAddresses.update(payment);
        await testWaitForRows(contactAddresses, isFirstPaid);

        contactAddresses.update({ ...contactAddress, signature: OTHER_SIGNATURE, isPaid: false });

        expect(await testWaitForRows(contactAddresses, hasSignature(OTHER_SIGNATURE))).toEqual([
            expect.objectContaining({ isPaid: true }),
        ]);
    });

    it('removes a paid address and adds it again to the same row, still paid', async () => {
        await using suite = await testCreateStorage();
        const { contactAddresses } = suite.storage.data;
        contactAddresses.update(contactAddress);
        contactAddresses.update(payment);
        await testWaitForRows(contactAddresses, isFirstPaid);

        expect(contactAddresses.update(removal).success).toBe(true);

        const id = createSuiteSyncContactAddressId(contactAddress);
        expect(await testWaitForRows(contactAddresses, hasSignature(null))).toEqual([
            { id, ...removal, isPaid: true },
        ]);

        contactAddresses.update(contactAddress);

        expect(
            await testWaitForRows(contactAddresses, hasSignature(contactAddress.signature)),
        ).toEqual([{ id, ...contactAddress, isPaid: true }]);
    });

    it('removes and pays an address on one network only', async () => {
        await using suite = await testCreateStorage();
        const { contactAddresses } = suite.storage.data;
        const regtest = { networkSymbol: asNetworkSymbol('regtest') };
        contactAddresses.update(contactAddress);
        contactAddresses.update({ ...contactAddress, ...regtest });

        contactAddresses.update(removal);
        contactAddresses.update({ ...payment, ...regtest });

        const rows = await testWaitForRows(
            contactAddresses,
            all => hasCount(2)(all) && all.some(({ isPaid }) => isPaid),
        );
        expect(rows).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ networkSymbol: 'test', signature: null, isPaid: false }),
                expect.objectContaining({
                    networkSymbol: 'regtest',
                    signature: contactAddress.signature,
                    isPaid: true,
                }),
            ]),
        );
    });

    it('tells a running Suite that another one removed the address and added it again', async () => {
        await using relay = await testCreateRelay();
        await using first = await testCreateStorage();
        await using second = await testCreateStorage();
        await first.storage.updateRelayUrl(relay.url);
        await second.storage.updateRelayUrl(relay.url);

        // One listener all along, as Redux has. It would never hear of a row that is left out.
        const signatures: (string | null | undefined)[] = [];
        second.storage.data.contactAddresses.subscribe({
            onChange: ([row]) => signatures.push(row?.signature),
        });

        first.storage.data.contactAddresses.update(contactAddress);
        await testWaitForRows(
            second.storage.data.contactAddresses,
            hasSignature(contactAddress.signature),
        );
        expect(signatures.at(-1)).toBe(contactAddress.signature);

        first.storage.data.contactAddresses.update(removal);
        await testWaitForRows(second.storage.data.contactAddresses, hasSignature(null));
        expect(signatures.at(-1)).toBeNull();

        first.storage.data.contactAddresses.update({
            ...contactAddress,
            signature: OTHER_SIGNATURE,
        });
        await testWaitForRows(second.storage.data.contactAddresses, hasSignature(OTHER_SIGNATURE));
        expect(signatures.at(-1)).toBe(OTHER_SIGNATURE);
    });

    // The Suite that writes once more is the later one, and its write wins.
    it.each([
        { later: 'the removal', removals: 2, additions: 1, signature: null },
        { later: 'the addition', removals: 1, additions: 2, signature: OTHER_SIGNATURE },
    ])(
        'ends up the same in two Suites that remove and add an address at once, $later later',
        async ({ removals, additions, signature }) => {
            await using relay = await testCreateRelay();
            await using removing = await testCreateStorage();
            await using adding = await testCreateStorage();
            const removingTable = removing.storage.data.contactAddresses;
            const addingTable = adding.storage.data.contactAddresses;
            removingTable.update(contactAddress);
            addingTable.update(contactAddress);

            for (let i = 0; i < removals; i++) {
                removingTable.update(removal);
            }
            for (let i = 0; i < additions; i++) {
                addingTable.update({ ...contactAddress, signature: OTHER_SIGNATURE });
            }
            await testWaitForRows(removingTable, hasSignature(null));
            await testWaitForRows(addingTable, hasSignature(OTHER_SIGNATURE));

            // The payment reaches the other Suite with the rest, so it shows when they are in sync.
            (signature === null ? addingTable : removingTable).update(payment);
            await removing.storage.updateRelayUrl(relay.url);
            await adding.storage.updateRelayUrl(relay.url);

            const isInSync = (rows: SuiteSyncContactAddress[]) =>
                hasSignature(signature)(rows) && isFirstPaid(rows);
            const expected = [
                {
                    id: createSuiteSyncContactAddressId(contactAddress),
                    ...contactAddress,
                    signature,
                    isPaid: true,
                },
            ];
            expect(await testWaitForRows(removingTable, isInSync)).toEqual(expected);
            expect(await testWaitForRows(addingTable, isInSync)).toEqual(expected);
        },
    );

    it('keeps an address removed when another Suite pays it without knowing of the removal', async () => {
        await using relay = await testCreateRelay();
        await using removing = await testCreateStorage();
        await using paying = await testCreateStorage();
        const removingTable = removing.storage.data.contactAddresses;
        const payingTable = paying.storage.data.contactAddresses;
        removingTable.update(contactAddress);
        removingTable.update(removal);
        payingTable.update(contactAddress);
        // More writes, so that this Suite's are the later ones and would win.
        payingTable.update(payment);
        payingTable.update(payment);
        await testWaitForRows(removingTable, hasSignature(null));
        await testWaitForRows(payingTable, isFirstPaid);

        await removing.storage.updateRelayUrl(relay.url);
        await paying.storage.updateRelayUrl(relay.url);

        const isInSync = (rows: SuiteSyncContactAddress[]) =>
            hasSignature(null)(rows) && isFirstPaid(rows);
        expect(await testWaitForRows(removingTable, isInSync)).toHaveLength(1);
        expect(await testWaitForRows(payingTable, isInSync)).toHaveLength(1);
    });

    it('keeps the paid flag when another Suite stores the same address without knowing of it', async () => {
        await using relay = await testCreateRelay();
        await using first = await testCreateStorage();
        await using second = await testCreateStorage();
        first.storage.data.contactAddresses.update(contactAddress);
        first.storage.data.contactAddresses.update(payment);
        second.storage.data.contactAddresses.update(contactAddress);
        // More writes, so that this Suite's are the later ones and would win.
        second.storage.data.contactAddresses.update(contactAddress);
        second.storage.data.contactAddresses.update(contactAddress);
        await testWaitForRows(second.storage.data.contactAddresses, hasCount(1));

        await first.storage.updateRelayUrl(relay.url);
        await second.storage.updateRelayUrl(relay.url);

        const rows = await testWaitForRows(second.storage.data.contactAddresses, isFirstPaid);

        expect(rows).toHaveLength(1);
    });

    it('ignores a row without a network, which early development builds stored', async () => {
        await using suite = await testCreateStorage();
        const { contactAddresses } = suite.storage.data;
        suite.evolu.update('contactAddress', {
            id: createIdFromString<'ContactAddressEvoluId'>('without a network'),
            contactId: ContactIdColumn.orThrow(contactAddress.contactId),
        });
        contactAddresses.update(contactAddress);

        expect(await testWaitForRows(contactAddresses, hasCount(1))).toEqual([
            expect.objectContaining({ networkSymbol: 'test' }),
        ]);
    });

    it.each([
        ['no network', { ...contactAddress, networkSymbol: undefined }],
        ['no signature', { ...contactAddress, signature: undefined }],
        ['an empty signature', { ...contactAddress, signature: '' }],
        ['a payment that repeats the signature', { ...contactAddress, isPaid: true }],
        ['an invalid coin type', { ...contactAddress, slip44: -1 }],
        [
            'another spelling of the contact ID',
            { ...contactAddress, contactId: contactAddress.contactId.toUpperCase() },
        ],
    ])('refuses %s and keeps the values out of the error', async (_, row) => {
        await using suite = await testCreateStorage();

        const result = suite.storage.data.contactAddresses.update(row);

        expect(result.success).toBe(false);
        expect(JSON.stringify(result)).not.toMatch(/contact1|mvbu1/i);
    });
});
