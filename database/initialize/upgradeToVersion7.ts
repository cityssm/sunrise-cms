import type { DatabaseSync } from 'node:sqlite'
import { debuglog } from 'node:util'

import { DEBUG_NAMESPACE } from '../../debug.config.js'
import { sunriseDatabasePath } from '../../helpers/database.helpers.js'

import { hasTableColumn } from './helpers.js'

const debug = debuglog(`${DEBUG_NAMESPACE}:database:upgradeToVersion7`)

export default function upgradeToVersion7(database: DatabaseSync): 7 {
  const newVersion = 7

  try {
    database.exec('BEGIN')

    if (
      !hasTableColumn(database, 'WorkOrderStatuses', 'workOrderStatusIconClass')
    ) {
      database.exec(/* sql */ `
        ALTER TABLE WorkOrderStatuses
        ADD COLUMN workOrderStatusIconClass VARCHAR(100) NOT NULL DEFAULT 'fa-circle'
      `)
    }

    if (
      !hasTableColumn(database, 'WorkOrderStatuses', 'workOrderStatusColor')
    ) {
      database.exec(/* sql */ `
        ALTER TABLE WorkOrderStatuses
        ADD COLUMN workOrderStatusColor CHAR(6) NOT NULL DEFAULT '000000'
      `)
    }

    database.exec(`PRAGMA user_version = ${newVersion}`)
    database.exec('COMMIT')
  } catch (error) {
    database.exec('ROLLBACK')
    throw error
  }

  debug(`Updated ${sunriseDatabasePath} to database user version ${newVersion}`)

  return newVersion
}
