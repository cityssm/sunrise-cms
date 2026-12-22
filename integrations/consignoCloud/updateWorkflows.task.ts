import { Cron } from 'croner'

import getConsignoCloudContractMetadata from '../../database/getConsignoCloudContractMetadata.js'

import pollWorkflow, { clearApiCache } from './pollWorkflow.js'

const taskUser: User = {
  username: 'task.updateConsignoWorkflows',
  userProperties: {
    canUpdateCemeteries: false,
    canUpdateContracts: true,
    canUpdateTransactions: false,
    canUpdateWorkOrders: false,
    isAdmin: false
  },
  userSettings: {}
}

async function updateConsignoWorkflows(): Promise<void> {
  const consignoCloudMetadata = getConsignoCloudContractMetadata()

  for (const [contractId, metadata] of Object.entries(consignoCloudMetadata)) {
    // eslint-disable-next-line no-await-in-loop
    await pollWorkflow(
      {
        contractId,
        metadata
      },
      taskUser
    )
  }

  // Clear the API cache after polling all workflows
  clearApiCache()
}

const job = new Cron('@hourly', {}, updateConsignoWorkflows)

await job.trigger()
