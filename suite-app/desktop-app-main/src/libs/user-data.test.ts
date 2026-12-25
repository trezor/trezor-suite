import { app } from 'electron';
import fs from 'fs';
import path from 'path';

import type { ILogger } from './logger';
import {
    clearAppData,
    initUserData,
    open,
    read,
    readDir,
    rename,
    resolveDirectoryInUserDataDir,
    resolvePathInUserDataDir,
    save,
} from './user-data';

const logger: Pick<ILogger, 'error'> = {
    error: jest.fn(),
};

jest.mock('electron', () => ({
    app: {
        getPath: jest.fn(() => '/tmp/user-data'),
        setPath: jest.fn(),
    },
}));

let mockIsDevEnv = false;

jest.mock('@suite-common/suite-utils', () => ({
    get isDevEnv() {
        return mockIsDevEnv;
    },
}));

describe('resolveDirectoryInUserDataDir', () => {
    it('resolves a directory inside the user data directory', () => {
        const metadataResult = resolveDirectoryInUserDataDir('metadata');

        expect(metadataResult).toStrictEqual({
            success: true,
            payload: {
                dir: path.resolve('/tmp/user-data', 'metadata'),
            },
        });

        const rootDirResult = resolveDirectoryInUserDataDir('');

        expect(rootDirResult).toStrictEqual({
            success: true,
            payload: {
                dir: path.resolve('/tmp/user-data'),
            },
        });
    });

    it('rejects directory path traversal', () => {
        const result = resolveDirectoryInUserDataDir('../../OtherApp');

        expect(result).toStrictEqual({
            success: false,
            error: 'Path traversal attempt detected, directory: "../../OtherApp"',
        });
    });

    it('rejects directory path traversal partially matching the user-data path', () => {
        const result = resolveDirectoryInUserDataDir('../user-data-but-now-different');

        expect(result).toStrictEqual({
            success: false,
            error: 'Path traversal attempt detected, directory: "../user-data-but-now-different"',
        });
    });
});

describe('resolvePathInUserDataDir', () => {
    it('resolves a file inside the user data directory', () => {
        const metadataResult = resolvePathInUserDataDir('metadata', 'labels.json');

        expect(metadataResult).toStrictEqual({
            success: true,
            payload: {
                dir: path.resolve('/tmp/user-data', 'metadata'),
                file: path.resolve('/tmp/user-data', 'metadata', 'labels.json'),
            },
        });

        const rootDirResult = resolvePathInUserDataDir('', 'labels.json');

        expect(rootDirResult).toStrictEqual({
            success: true,
            payload: {
                dir: path.resolve('/tmp/user-data'),
                file: path.resolve('/tmp/user-data', 'labels.json'),
            },
        });
    });

    it('rejects directory path traversal', () => {
        const result = resolvePathInUserDataDir('../../OtherApp', 'labels.json');

        expect(result).toStrictEqual({
            success: false,
            error: 'Path traversal attempt detected, directory: "../../OtherApp"',
        });
    });

    it('rejects file path traversal', () => {
        const result = resolvePathInUserDataDir('metadata', '../outside.txt');

        expect(result).toStrictEqual({
            success: false,
            error: 'Path traversal attempt detected, file: "../outside.txt"',
        });
    });
});

describe('user-data path traversal protection', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('rejects file path traversal in save()', async () => {
        const result = await save({
            directory: '/metadata',
            name: '../../../OtherApp/outside.txt',
            content: 'payload',
            encoding: 'utf-8',
            logger,
        });

        expect(result).toStrictEqual({
            success: false,
            error: 'Path traversal attempt detected, file: "../../../OtherApp/outside.txt"',
        });
    });

    it('rejects directory and file path traversal in save()', async () => {
        const result = await save({
            directory: '../../metadata',
            name: '../outside.txt',
            content: 'payload',
            encoding: 'utf-8',
            logger,
        });

        expect(result).toStrictEqual({
            success: false,
            error: 'Path traversal attempt detected, directory: "../../metadata"',
        });
    });

    it('rejects file path traversal in read()', async () => {
        const result = await read({
            directory: '/metadata',
            name: '../../outside.txt',
            logger,
        });

        expect(result).toStrictEqual({
            success: false,
            error: 'Path traversal attempt detected, file: "../../outside.txt"',
        });
    });

    it('rejects file path traversal in rename()', async () => {
        const result = await rename({
            directory: '/metadata',
            from: 'labels.json',
            to: '../outside.txt',
            logger,
        });

        expect(result).toStrictEqual({
            success: false,
            error: 'Path traversal attempt detected, file: "../outside.txt"',
        });
    });

    it('rejects directory path traversal in readDir()', async () => {
        const result = await readDir({ directory: '../../OtherApp', logger });

        expect(result).toStrictEqual({
            success: false,
            error: 'Path traversal attempt detected, directory: "../../OtherApp"',
        });
    });

    it('allows reading user data root directory', async () => {
        const result = await readDir({ directory: '', logger });

        expect(result.success).toBe(true);
    });

    it('rejects directory path traversal in open()', async () => {
        const result = await open({ directory: '../../OtherApp', logger });

        expect(result).toStrictEqual({
            success: false,
            error: 'Path traversal attempt detected, directory: "../../OtherApp"',
        });
    });
});

describe('initUserData', () => {
    const localUserDataDir = path.join('/tmp/user-data', '@trezor/suite-desktop-local');
    const customUserDataDir = path.resolve('/tmp/second-suite');

    const initUserDataWithEnv = (isDevEnv: boolean, SUITE_DESKTOP_USER_DATA_DIR?: string) => {
        mockIsDevEnv = isDevEnv;
        jest.replaceProperty(process, 'env', { ...process.env, SUITE_DESKTOP_USER_DATA_DIR });
        initUserData();
    };

    beforeEach(() => {
        jest.spyOn(fs, 'accessSync').mockReturnValue();
        jest.spyOn(fs, 'mkdirSync').mockReturnValue(undefined);
        jest.mocked(app.setPath).mockClear();
    });

    afterEach(() => {
        mockIsDevEnv = false;
        jest.restoreAllMocks();
    });

    it.each([undefined, ''])('uses the local directory in a dev build when set to %p', value => {
        initUserDataWithEnv(true, value);

        expect(app.setPath).toHaveBeenCalledTimes(1);
        expect(app.setPath).toHaveBeenCalledWith('userData', localUserDataDir);
    });

    it('uses and creates the directory from the environment in a dev build', () => {
        initUserDataWithEnv(true, '/tmp/second-suite');

        expect(fs.mkdirSync).toHaveBeenCalledWith(customUserDataDir, { recursive: true });
        expect(app.setPath).toHaveBeenCalledTimes(1);
        expect(app.setPath).toHaveBeenCalledWith('userData', customUserDataDir);
    });

    it('ignores the environment in a production build', () => {
        initUserDataWithEnv(false, '/tmp/second-suite');

        expect(fs.mkdirSync).not.toHaveBeenCalled();
        expect(app.setPath).not.toHaveBeenCalled();
    });
});

describe('clearAppData', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('removes user data directory', async () => {
        const rmSpy = jest.spyOn(fs.promises, 'rm').mockResolvedValue();

        const result = await clearAppData({ logger });

        expect(result).toStrictEqual({ success: true });
        expect(rmSpy).toHaveBeenCalledWith('/tmp/user-data', {
            recursive: true,
            force: true,
        });
    });
});
