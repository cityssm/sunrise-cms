import assert from 'node:assert'
import fs from 'node:fs'
import { describe, it } from 'node:test'

import getBurialSiteTypes from '../database/getBurialSiteTypes.js'
import getPaymentTypes from '../database/getPaymentTypes.js'
import { initializeDatabase } from '../database/initialize/initializeDatabase.js'
import {
  sunriseDatabasePath as databasePath,
  getDatabaseConnection,
  sunriseDatabasePathTesting,
  useTestDatabases
} from '../helpers/database.helpers.js'

// eslint-disable-next-line node-test/no-async-describe
await describe('Initialize Database', async () => {
  await it('initializes the database', () => {
    assert.ok(useTestDatabases, 'Test database must be used!')

    assert.strictEqual(
      databasePath,
      sunriseDatabasePathTesting,
      'Database path does not match the testing database'
    )

    if (fs.existsSync(databasePath)) {
      try {
        fs.unlinkSync(databasePath)

        // eslint-disable-next-line node-test/no-conditional-assertion
        assert.ok(
          !fs.existsSync(databasePath),
          'Existing database file was not deleted'
        )
      } catch (error) {
        // eslint-disable-next-line no-console
        console.log('Error deleting existing database file:', error)
      }
    }

    const isDatabaseInitialized = initializeDatabase()

    assert.ok(isDatabaseInitialized, 'Database initialization failed')

    assert.notStrictEqual(
      getBurialSiteTypes().length,
      0,
      'No burial site types found'
    )

    assert.notStrictEqual(getPaymentTypes().length, 0, 'No payment types found')

    const database = getDatabaseConnection(true)

    try {
      assertProvinceColumnType(
        database,
        'Cemeteries',
        'cemeteryProvince',
        'VARCHAR(3)'
      )
      assertProvinceColumnType(
        database,
        'FuneralHomes',
        'funeralHomeProvince',
        'VARCHAR(3)'
      )
      assertProvinceColumnType(
        database,
        'Contracts',
        'purchaserProvince',
        'VARCHAR(3)'
      )
      assertProvinceColumnType(
        database,
        'ContractInterments',
        'deceasedProvince',
        'VARCHAR(3)'
      )
    } finally {
      database.close()
    }
  })
})

function assertProvinceColumnType(
  database: ReturnType<typeof getDatabaseConnection>,
  tableName: string,
  columnName: string,
  expectedType: string
): void {
  const columns = database
    .prepare(`PRAGMA table_info(${tableName})`)
    .all() as Array<{ name: string; type: string }>

  const provinceColumn = columns.find(
    (columnRow) => columnRow.name === columnName
  )

  assert.notStrictEqual(
    provinceColumn,
    undefined,
    `${tableName}.${columnName} column was not found`
  )

  assert.strictEqual(
    provinceColumn?.type,
    expectedType,
    `${tableName}.${columnName} should be ${expectedType}`
  )
}
