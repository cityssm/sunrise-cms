import { fork } from 'node:child_process';
import process from 'node:process';
import { debuglog } from 'node:util';
import { DEBUG_NAMESPACE } from '../../debug.config.js';
import { getConfigProperty } from '../../helpers/config.helpers.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:integrations:msGraphCalendar:taskStart`);
const canRunSyncCalendarTask = process.env.DISABLE_AUDIT_LOG !== 'true' &&
    getConfigProperty('integrations.msGraphCalendar.integrationIsEnabled') &&
    getConfigProperty('integrations.msGraphCalendar.apiConfig') !== undefined;
export function startMsGraphCalendarTask() {
    if (!canRunSyncCalendarTask) {
        return;
    }
    const taskProcess = fork('./integrations/msGraphCalendar/syncCalendar.task.js');
    taskProcess.on('exit', (code) => {
        debug(`SyncCalendar task exited with code ${code}`);
    });
}
