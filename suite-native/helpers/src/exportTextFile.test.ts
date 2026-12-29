import { Platform } from 'react-native';

import { exportTextFile } from './exportTextFile';

const mockSteps: string[] = [];

jest.mock('expo-file-system', () => ({
    File: jest.fn().mockImplementation(() => ({
        exists: false,
        create: jest.fn(),
        write: async () => {
            await new Promise(resolve => setTimeout(resolve, 0));
            mockSteps.push('written');
        },
        delete: () => mockSteps.push('deleted'),
        uri: 'file:///cache/export.txt',
    })),
    Paths: { cache: 'file:///cache' },
}));

jest.mock('expo-sharing', () => ({
    shareAsync: () => {
        mockSteps.push('shared');

        return Promise.resolve();
    },
}));

describe('exportTextFile', () => {
    const originalPlatformOS = Platform.OS;

    afterAll(() => {
        Platform.OS = originalPlatformOS;
    });

    it('shares the file on iOS only after its content is written and then deletes it', async () => {
        Platform.OS = 'ios';

        await exportTextFile({
            fileName: 'export.txt',
            content: 'content',
            mimeType: 'text/plain',
            uti: 'public.plain-text',
        });

        expect(mockSteps).toEqual(['written', 'shared', 'deleted']);
    });
});
