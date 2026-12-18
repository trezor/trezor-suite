import { HouseIcon } from '@trezor/icons';

import { filterGlobalSearchItems } from './filterGlobalSearchItems';
import { type GlobalSearchItem } from './globalSearchTypes';

const ADDRESS = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';

const mockItem = (
    item: Partial<GlobalSearchItem> & Pick<GlobalSearchItem, 'id'>,
): GlobalSearchItem => ({
    section: 'pages',
    title: item.id,
    icon: { type: 'icon', icon: HouseIcon },
    target: { type: 'route', payload: { routeName: 'suite-index' } },
    ...item,
});

const home = mockItem({ id: 'home', title: 'Home', isSuggested: true });
const earn = mockItem({ id: 'earn', title: 'Earn', keywords: ['staking'], isSuggested: true });
const send = mockItem({ id: 'send', section: 'actions', title: 'Send' });
const sendBitcoin = mockItem({
    id: 'send-bitcoin',
    section: 'actions',
    title: 'Send Bitcoin',
    keywords: ['BTC'],
});
const bitcoin = mockItem({
    id: 'bitcoin',
    section: 'assets',
    title: 'Bitcoin (BTC)',
    isSuggested: true,
});
const account = mockItem({
    id: 'account',
    section: 'accounts',
    title: 'Savings',
    hint: { type: 'text', text: 'Bitcoin' },
    identifiers: [ADDRESS],
    identifierHint: 'Your address in this account',
});

const items = [home, earn, send, sendBitcoin, bitcoin, account];

const getIds = (query: string) =>
    filterGlobalSearchItems(items, query).map(group => ({
        section: group.section,
        ids: group.items.map(item => item.id),
    }));

describe(filterGlobalSearchItems.name, () => {
    it('lists only the suggested items while nothing is typed', () => {
        expect(getIds('  ')).toEqual([
            { section: 'pages', ids: ['home', 'earn'] },
            { section: 'assets', ids: ['bitcoin'] },
        ]);
    });

    it('matches titles regardless of letter case', () => {
        expect(getIds('HOME')).toEqual([{ section: 'pages', ids: ['home'] }]);
    });

    it('matches keywords that the title does not contain', () => {
        expect(getIds('staking')).toEqual([{ section: 'pages', ids: ['earn'] }]);
    });

    it('requires every typed word, so an action can be narrowed to an asset', () => {
        expect(getIds('send btc')).toEqual([{ section: 'actions', ids: ['send-bitcoin'] }]);
    });

    it('puts the section with the closest match first', () => {
        expect(getIds('bitcoin')).toEqual([
            { section: 'assets', ids: ['bitcoin'] },
            { section: 'actions', ids: ['send-bitcoin'] },
        ]);
    });

    it('finds an account by one of its addresses and says why it matched', () => {
        const [group] = filterGlobalSearchItems(items, ADDRESS.toUpperCase());

        expect(group?.items).toEqual([
            { ...account, hint: { type: 'text', text: 'Your address in this account' } },
        ]);
    });

    it('does not match an address by a few characters from its middle', () => {
        expect(getIds('srrr7x')).toEqual([]);
    });

    it('finds a hexadecimal ID typed with or without its 0x prefix', () => {
        const transaction = mockItem({
            id: 'transaction',
            section: 'transactions',
            identifiers: ['0xAbCdEf0123456789'],
        });

        expect(filterGlobalSearchItems([transaction], 'abcdef01')[0]?.items).toEqual([transaction]);
        expect(filterGlobalSearchItems([transaction], '0xabcdef01')[0]?.items).toEqual([
            transaction,
        ]);
    });

    it('matches only the beginning of words', () => {
        expect(getIds('arn')).toEqual([]);
        expect(getIds('coin')).toEqual([]);
        expect(getIds('bit')).toEqual([
            { section: 'assets', ids: ['bitcoin'] },
            { section: 'actions', ids: ['send-bitcoin'] },
        ]);
    });

    it('caps the number of items shown per section', () => {
        const manyItems = Array.from({ length: 10 }, (_, index) =>
            mockItem({ id: `page-${index}`, title: `Page ${index}` }),
        );

        expect(filterGlobalSearchItems(manyItems, 'page')[0]?.items).toHaveLength(6);
    });
});
