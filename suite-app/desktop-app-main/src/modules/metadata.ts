/**
 * Metadata feature (save/load metadata locally)
 */
import { ipcMain } from '../ipcMain';
import type { ModuleInit } from './module';
import { read, readDir, rename, save } from '../libs/user-data';

const DATA_DIR = '/metadata';

// Suite keeps only labeling files (`<hash>.mtdt`, `<hash>_v<version>.mtdt`) and password files (`<hash>.pswd`)
// in this directory, so no other name is read, written or renamed here.
const FILE_NAME = /^[0-9a-f]{64}(?:_v\d+)?\.mtdt$|^[0-9a-f]{64}\.pswd$/;

const isFileName = (name: unknown): name is string =>
    typeof name === 'string' && FILE_NAME.test(name);

const invalidFileName = (name: unknown) => ({
    success: false as const,
    error: `Invalid metadata file name: ${String(name)}`,
});

export const SERVICE_NAME = 'metadata';

export const init: ModuleInit = ({ logger }) => {
    ipcMain.handle('metadata/write', async (_, message) => {
        if (!isFileName(message.file)) return invalidFileName(message.file);
        logger.info(SERVICE_NAME, `Writing metadata to ${DATA_DIR}/${message.file}`);
        const resp = await save({
            directory: DATA_DIR,
            name: message.file,
            content: message.content,
            encoding: 'utf-8',
            logger,
        });

        return resp;
    });

    ipcMain.handle('metadata/read', async (_, message) => {
        if (!isFileName(message.file)) return invalidFileName(message.file);
        logger.info(SERVICE_NAME, `Reading metadata from ${DATA_DIR}/${message.file}`);
        const resp = await read({
            directory: DATA_DIR,
            name: message.file,
            logger,
        });

        return resp;
    });

    ipcMain.handle('metadata/get-files', async () => {
        logger.info(SERVICE_NAME, `Retrieving metadata file names from ${DATA_DIR}`);
        const resp = await readDir({
            directory: DATA_DIR,
            logger,
        });

        return resp;
    });

    ipcMain.handle('metadata/rename-file', async (_, message) => {
        const { file, to } = message;
        if (!isFileName(file)) return invalidFileName(file);
        if (!isFileName(to)) return invalidFileName(to);
        logger.info(SERVICE_NAME, `Renaming metadata file ${file} name to ${to}`);
        const resp = await rename({
            directory: DATA_DIR,
            from: file,
            to,
            logger,
        });

        return resp;
    });
};
