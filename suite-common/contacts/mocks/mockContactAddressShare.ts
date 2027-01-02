import type { ContactAddressShare } from '../src/contactAttestation';

/**
 * The address attestation that the firmware's `core/tests/test_apps.common.contacts.py` verifies,
 * made there with the BIP-340 reference implementation.
 */
export const mockContactAddressShare = (
    data: Partial<ContactAddressShare> = {},
): ContactAddressShare => ({
    contactId: 'contact1lycg5qvjtrp3qjf5f7zl382j9x6nrjz9sdhenvyxq8c3808qxmusf0nngf',
    pubkey: 'f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9',
    slip44: 1815,
    address:
        'addr1q8v42wjda8r6mpfj40d36znlgfdcqp7jtj03ah8skh6u8wnrqua2vw243tmjfjt0h5wsru6appuz8c0pfd75ur7myyeqsx9990',
    signature:
        'efe6c954bca3c963b8dfb0299b2dec4d6c3a9edb86cda73cb44a53f292638e7740e80b6e9baa7543b162ae946198bd7737cecd9be8fa59bb19b039829c5448b4',
    ...data,
});
