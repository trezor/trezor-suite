import { asNetworkSymbol } from '@trezor/network-module-types';

import { buildAssetPickerListItems } from './buildAssetPickerListItems';

const btc = { networkSymbol: asNetworkSymbol('btc'), value: 'btc' };
const eth = { networkSymbol: asNetworkSymbol('eth'), value: 'eth' };
const group = { key: 'more', label: 'More', rows: [eth] };
const empty = { key: 'empty', label: 'Empty', rows: [] };

describe('buildAssetPickerListItems', () => {
    it('places one groups card after the rows and a space between sections', () => {
        expect(
            buildAssetPickerListItems([
                { label: 'First', rows: [btc, eth], groups: [group] },
                { label: 'Second', rows: [eth] },
            ]),
        ).toEqual([
            { type: 'label', label: 'First' },
            { type: 'row', row: btc },
            { type: 'row', row: eth },
            { type: 'groups', groups: [group] },
            { type: 'space' },
            { type: 'label', label: 'Second' },
            { type: 'row', row: eth },
        ]);
    });

    it('keeps group-only sections without empty groups, orphan labels or extra spaces', () => {
        expect(
            buildAssetPickerListItems([
                { label: 'Empty', rows: [], groups: [empty] },
                { rows: [], groups: [empty, group] },
                { rows: [] },
                { rows: [btc], groups: [empty] },
            ]),
        ).toEqual([
            { type: 'groups', groups: [group] },
            { type: 'space' },
            { type: 'row', row: btc },
        ]);
    });
});
