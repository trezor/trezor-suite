import { Platform } from 'react-native';

import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const PICKER_CANCELLED_ERROR_CODE = 'ERR_PICKER_CANCELLED';

type ExportTextFileParams = {
    fileName: string;
    content: string;
    mimeType: string;
    uti: string;
};

export type ExportTextFileResult =
    | { success: true }
    | { success: false; reason: 'fileSavingNotSupported' | 'exportFailed' | 'cancelled' };

const saveFile = async ({
    fileName,
    content,
    mimeType,
    uti,
}: ExportTextFileParams): Promise<void> => {
    if (Platform.OS === 'android') {
        const dir = await Directory.pickDirectoryAsync();
        const newFile = dir.createFile(fileName, mimeType);
        await newFile.write(content);
    } else if (Platform.OS === 'ios') {
        const cachedFile = new File(Paths.cache, fileName);

        if (cachedFile.exists) {
            cachedFile.delete();
        }

        try {
            cachedFile.create();
            // Sharing must wait for the write, otherwise it hands over an unfinished file.
            await cachedFile.write(content);

            await Sharing.shareAsync(cachedFile.uri, { UTI: uti });
        } finally {
            cachedFile.delete();
        }
    } else {
        throw new Error('fileSavingNotSupported');
    }
};

export const exportTextFile = async (
    params: ExportTextFileParams,
): Promise<ExportTextFileResult> => {
    try {
        await saveFile(params);
    } catch (error) {
        if (error instanceof Error && error.message === 'fileSavingNotSupported') {
            return { success: false, reason: 'fileSavingNotSupported' };
        }

        if (error?.code === PICKER_CANCELLED_ERROR_CODE) {
            return { success: false, reason: 'cancelled' };
        }

        return { success: false, reason: 'exportFailed' };
    }

    return { success: true };
};
