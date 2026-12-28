import { triggerWebDownloadFile } from './triggerWebDownloadFile';

export const downloadTextFile = (value: string, filename: string) =>
    triggerWebDownloadFile(new Blob([value], { type: 'text/plain;charset=utf-8' }), filename);
