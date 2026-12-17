import type { DatabaseSync } from 'node:sqlite'
import { debuglog } from 'node:util'

import { DEBUG_NAMESPACE } from '../../debug.config.js'
import { sunriseDatabasePath } from '../../helpers/database.helpers.js'

import { hasTableColumn } from './helpers.js'

const debug = debuglog(`${DEBUG_NAMESPACE}:database:upgradeToVersion8`)

export default function upgradeToVersion8(database: DatabaseSync): 8 {
  const newVersion = 8

  try {
    database.exec('BEGIN')

    if (!hasTableColumn(database, 'Users', 'canUpdateTransactions')) {
      database.exec(/* sql */ `
        ALTER TABLE Users
        ADD COLUMN canUpdateTransactions bit NOT NULL DEFAULT 0
      `)

      database.exec(/* sql */ `
        UPDATE Users
        SET
          canUpdateTransactions = canUpdateContracts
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
