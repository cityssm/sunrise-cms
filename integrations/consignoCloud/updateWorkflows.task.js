import { Cron } from 'croner';
import getConsignoCloudContractMetadata from '../../database/getConsignoCloudContractMetadata.js';
import pollWorkflow, { clearApiCache } from './pollWorkflow.js';
const taskUser = {
    username: 'task.updateConsignoWorkflows',
    userProperties: {
        canUpdateCemeteries: false,
        canUpdateContracts: true,
        canUpdateTransactions: false,
        canUpdateWorkOrders: false,
        isAdmin: false
    },
    userSettings: {}
};
async function updateConsignoWorkflows() {
    const consignoCloudMetadata = getConsignoCloudContractMetadata();
    for (const [contractId, metadata] of Object.entries(consignoCloudMetadata)) {
        await pollWorkflow({
            contractId,
            metadata
        }, taskUser);
    }
    clearApiCache();
}
const job = new Cron('@hourly', {}, updateConsignoWorkflows);
await job.trigger();
