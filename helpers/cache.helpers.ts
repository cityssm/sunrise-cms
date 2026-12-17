/* eslint-disable @typescript-eslint/naming-convention */

import cluster from 'node:cluster'
import process from 'node:process'
import { debuglog } from 'node:util'

import { DEBUG_NAMESPACE } from '../debug.config.js'
import type {
  ClearCacheWorkerMessage,
  WorkerMessage
} from '../types/app.types.js'

import { clearApiKeysCache, getCachedApiKeys } from './cache/apiKeys.cache.js'
import {
  clearBurialSiteStatusesCache,
  getCachedBurialSiteStatuses
} from './cache/burialSiteStatuses.cache.js'
import {
  clearBurialSiteTypesCache,
  getCachedBurialSiteTypes
} from './cache/burialSiteTypes.cache.js'
import {
  clearCemeteriesCache,
  getCachedCemeteries
} from './cache/cemeteries.cache.js'
import {
  clearCommittalTypesCache,
  getCachedCommittalTypes
} from './cache/committalTypes.cache.js'
import {
  clearCommentTypesCache,
  getCachedCommentTypes
} from './cache/commentTypes.cache.js'
import {
  clearContractTypesCache,
  getAllCachedContractTypeFields,
  getCachedContractTypes
} from './cache/contractTypes.cache.js'
import {
  clearIntermentContainerTypesCache,
  getCachedIntermentContainerTypes
} from './cache/intermentContainerTypes.cache.js'
import {
  clearIntermentDepthsCache,
  getCachedIntermentDepths
} from './cache/intermentDepths.cache.js'
import {
  clearPaymentTypesCache,
  getCachedPaymentTypes
} from './cache/paymentTypes.cache.js'
import {
  clearServiceTypesCache,
  getCachedServiceTypes
} from './cache/serviceTypes.cache.js'
import {
  clearSettingsCache,
  getCachedSettings
} from './cache/settings.cache.js'
import {
  clearWorkOrderMilestoneTypesCache,
  getCachedWorkOrderMilestoneTypes
} from './cache/workOrderMilestoneTypes.cache.js'
import {
  clearWorkOrderStatusesCache,
  getCachedWorkOrderStatuses
} from './cache/workOrderStatuses.cache.js'
import {
  clearWorkOrderTypesCache,
  getCachedWorkOrderTypes
} from './cache/workOrderTypes.cache.js'
import { getDatabaseConnection } from './database.helpers.js'

const debug = debuglog(`${DEBUG_NAMESPACE}:helpers:cache`)

/*
 * Cache Management
 */

export function preloadCaches(): void {
  debug('Preloading caches')

  const database = getDatabaseConnection()

  getCachedBurialSiteStatuses(false, database)
  getCachedBurialSiteTypes(false, database)
  getCachedCemeteries(database)
  getCachedContractTypes(false, database)
  getCachedCommittalTypes(false, database)
  getCachedCommentTypes(false, database)
  getCachedIntermentContainerTypes(false, database)
  getCachedIntermentDepths(false, database)
  getCachedPaymentTypes(false, database)
  getCachedServiceTypes(false, database)
  getCachedWorkOrderTypes(database)
  getCachedWorkOrderStatuses(database)
  getCachedWorkOrderMilestoneTypes(false, database)
  getCachedSettings(database)
  getAllCachedContractTypeFields(database)
  getCachedApiKeys(database)

  database.prepare('PRAGMA optimize').run()

  debug('Caches preloaded')
}

export const cacheTableClearFunctions = {
  BurialSites: clearCemeteriesCache,
  BurialSiteStatuses: clearBurialSiteStatusesCache,
  BurialSiteTypeFields: clearBurialSiteTypesCache,
  BurialSiteTypes: clearBurialSiteTypesCache,
  Cemeteries: clearCemeteriesCache,
  CommittalTypes: clearCommittalTypesCache,
  CommentTypes: clearCommentTypesCache,
  ContractTypeFields: clearContractTypesCache,
  ContractTypePrints: clearContractTypesCache,
  ContractTypes: clearContractTypesCache,
  FeeCategories: clearSettingsCache,
  Fees: clearSettingsCache,
  IntermentContainerTypes: clearIntermentContainerTypesCache,
  IntermentDepths: clearIntermentDepthsCache,
  PaymentTypes: clearPaymentTypesCache,
  ServiceTypes: clearServiceTypesCache,
  SunriseSettings: clearSettingsCache,
  UserSettings: clearApiKeysCache,
  WorkOrderMilestoneTypes: clearWorkOrderMilestoneTypesCache,
  WorkOrderStatuses: clearWorkOrderStatusesCache,
  WorkOrderTypes: clearWorkOrderTypesCache
} satisfies Record<string, () => void>

export type CacheTableNames = keyof typeof cacheTableClearFunctions

export const cacheTableNames = Object.keys(
  cacheTableClearFunctions
) as CacheTableNames[]

export function clearCacheByTableName(
  tableName: CacheTableNames,
  shouldRelayMessage = true
): void {
  cacheTableClearFunctions[tableName]()

  try {
    if (shouldRelayMessage && cluster.isWorker) {
      const workerMessage: ClearCacheWorkerMessage = {
        messageType: 'clearCache',
        tableName,
        timeMillis: Date.now(),

        pid: process.pid
      }

      debug(`Sending clear cache from worker: ${tableName}`)

      if (process.send !== undefined) {
        process.send(workerMessage)
      }
    }
  } catch {
    // ignore
  }
}

export function clearCaches(): void {
  clearBurialSiteStatusesCache()
  clearBurialSiteTypesCache()
  clearCemeteriesCache()
  clearCommittalTypesCache()
  clearCommentTypesCache()
  clearContractTypesCache()
  clearIntermentContainerTypesCache()
  clearIntermentDepthsCache()
  clearPaymentTypesCache()
  clearServiceTypesCache()
  clearSettingsCache()
  clearApiKeysCache()
  clearWorkOrderMilestoneTypesCache()
  clearWorkOrderTypesCache()

  debug('Caches cleared')
}

process.on('message', (message: WorkerMessage) => {
  if (message.messageType !== 'clearCache' || message.pid === process.pid) {
    return
  }

  debug(`Clearing cache: ${(message as ClearCacheWorkerMessage).tableName}`)

  clearCacheByTableName(
    (message as ClearCacheWorkerMessage).tableName as CacheTableNames,
    false
  )
})
