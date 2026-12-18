/* eslint-disable no-console */
import { uploadToCurrents } from './currentsUpload';
import { runProjectSafely } from './detox';
import {
    findNewDetoxArtifactsRootDir,
    listDetoxArtifactsRootDirs,
    redactLogArtifacts,
} from './detoxArtifacts';
import { processJUnitReport } from './junitReport';
import type { Action } from './quarantine';
import { readTestAttempts } from './testAttempts';
import type { ProjectConfig } from './types';

export const runAllProjects = async (
    projects: ProjectConfig[],
    headless: boolean,
    testFiles: string[],
    quarantinedActions: Action[] = [],
): Promise<void> => {
    const failedProjects: string[] = [];

    for (const project of projects) {
        const previousArtifactsRootDirs = listDetoxArtifactsRootDirs(project.target);
        const detoxFailed = await runProjectSafely(project, headless, testFiles);
        const artifactsRootDir = findNewDetoxArtifactsRootDir(
            project.target,
            previousArtifactsRootDirs,
        );
        if (artifactsRootDir) {
            redactLogArtifacts(artifactsRootDir);
        }
        const hasRemainingFailures = await processJUnitReport({
            projectName: project.projectName,
            detoxFailed,
            grep: project.grep,
            quarantinedActions,
            testAttempts: readTestAttempts(project.projectName),
            artifactsRootDir,
        });
        uploadToCurrents(project.projectName);

        // A project fails only when non-quarantined failures remain,
        // or when Detox crashed without producing a report at all.
        if (hasRemainingFailures) {
            failedProjects.push(project.projectName);
        }
    }

    if (failedProjects.length > 0) {
        console.error('\nThe following projects failed:');
        failedProjects.forEach(name => console.error(`- ${name}`));
        process.exit(1);
    } else {
        console.log('\nAll projects passed successfully');
    }
};
