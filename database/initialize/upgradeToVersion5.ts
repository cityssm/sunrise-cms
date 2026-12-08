import type { DatabaseSync } from 'node:sqlite'
import { debuglog } from 'node:util'

import { DEBUG_NAMESPACE } from '../../debug.config.js'
import { sunriseDatabasePath } from '../../helpers/database.helpers.js'

const debug = debuglog(`${DEBUG_NAMESPACE}:database:upgradeToVersion5`)

export default function upgradeToVersion5(database: DatabaseSync): 5 {
  const newVersion = 5

  const foreignKeysEnabled =
    (database.prepare('PRAGMA foreign_keys').get() as { foreign_keys: number })
      .foreign_keys === 1

  if (foreignKeysEnabled) {
    database.exec('PRAGMA foreign_keys = OFF')
  }

  try {
    database.exec('BEGIN')

    database.exec(/* sql */ `
      CREATE TABLE Cemeteries_new (
        cemeteryId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
        cemeteryName VARCHAR(200) NOT NULL,
        cemeteryKey VARCHAR(20) NOT NULL,
        cemeteryDescription TEXT,
        cemeteryLatitude DECIMAL(10, 8) CHECK (cemeteryLatitude BETWEEN -90 AND 90),
        cemeteryLongitude DECIMAL(11, 8) CHECK (cemeteryLongitude BETWEEN -180 AND 180),
        cemeterySvg VARCHAR(50),
        cemeteryAddress1 VARCHAR(50),
        cemeteryAddress2 VARCHAR(50),
        cemeteryCity VARCHAR(20),
        cemeteryProvince VARCHAR(3),
        cemeteryPostalCode VARCHAR(7),
        cemeteryPhoneNumber VARCHAR(30),
        parentCemeteryId INTEGER,
        findagraveCemeteryId INTEGER,
        isAvailableOnPortal bit NOT NULL DEFAULT 0,
        recordCreate_username VARCHAR(30) NOT NULL,
        recordCreate_timeMillis INTEGER NOT NULL,
        recordUpdate_username VARCHAR(30) NOT NULL,
        recordUpdate_timeMillis INTEGER NOT NULL,
        recordDelete_username VARCHAR(30),
        recordDelete_timeMillis INTEGER,
        FOREIGN KEY (parentCemeteryId) REFERENCES Cemeteries (cemeteryId)
      )
    `)

    database.exec(/* sql */ `
      INSERT INTO
        Cemeteries_new
      SELECT
        cemeteryId,
        cemeteryName,
        cemeteryKey,
        cemeteryDescription,
        cemeteryLatitude,
        cemeteryLongitude,
        cemeterySvg,
        cemeteryAddress1,
        cemeteryAddress2,
        cemeteryCity,
        cemeteryProvince,
        cemeteryPostalCode,
        cemeteryPhoneNumber,
        parentCemeteryId,
        findagraveCemeteryId,
        isAvailableOnPortal,
        recordCreate_username,
        recordCreate_timeMillis,
        recordUpdate_username,
        recordUpdate_timeMillis,
        recordDelete_username,
        recordDelete_timeMillis
      FROM
        Cemeteries
    `)

    database.exec('DROP TABLE Cemeteries')
    database.exec('ALTER TABLE Cemeteries_new RENAME TO Cemeteries')

    database.exec(/* sql */ `
      CREATE INDEX IF NOT EXISTS idx_Cemeteries_parentCemeteryId ON Cemeteries (parentCemeteryId, recordDelete_timeMillis)
    `)

    database.exec(/* sql */ `
      CREATE TABLE FuneralHomes_new (
        funeralHomeId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
        funeralHomeName VARCHAR(200) NOT NULL,
        funeralHomeKey VARCHAR(20) NOT NULL DEFAULT '',
        funeralHomeAddress1 VARCHAR(50),
        funeralHomeAddress2 VARCHAR(50),
        funeralHomeCity VARCHAR(20),
        funeralHomeProvince VARCHAR(3),
        funeralHomePostalCode VARCHAR(7),
        funeralHomePhoneNumber VARCHAR(30),
        isAvailableOnPortal bit NOT NULL DEFAULT 0,
        recordCreate_username VARCHAR(30) NOT NULL,
        recordCreate_timeMillis INTEGER NOT NULL,
        recordUpdate_username VARCHAR(30) NOT NULL,
        recordUpdate_timeMillis INTEGER NOT NULL,
        recordDelete_username VARCHAR(30),
        recordDelete_timeMillis INTEGER
      )
    `)

    database.exec(/* sql */ `
      INSERT INTO
        FuneralHomes_new
      SELECT
        funeralHomeId,
        funeralHomeName,
        funeralHomeKey,
        funeralHomeAddress1,
        funeralHomeAddress2,
        funeralHomeCity,
        funeralHomeProvince,
        funeralHomePostalCode,
        funeralHomePhoneNumber,
        isAvailableOnPortal,
        recordCreate_username,
        recordCreate_timeMillis,
        recordUpdate_username,
        recordUpdate_timeMillis,
        recordDelete_username,
        recordDelete_timeMillis
      FROM
        FuneralHomes
    `)

    database.exec('DROP TABLE FuneralHomes')
    database.exec('ALTER TABLE FuneralHomes_new RENAME TO FuneralHomes')

    database.exec(/* sql */ `
      CREATE TABLE Contracts_new (
        contractId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
        contractNumber VARCHAR(50) NOT NULL DEFAULT '',
        contractTypeId INTEGER NOT NULL,
        burialSiteId INTEGER,
        contractStartDate INTEGER NOT NULL CHECK (contractStartDate > 0),
        contractEndDate INTEGER CHECK (contractEndDate > 0),
        purchaserName VARCHAR(100) NOT NULL,
        purchaserAddress1 VARCHAR(50),
        purchaserAddress2 VARCHAR(50),
        purchaserCity VARCHAR(20),
        purchaserProvince VARCHAR(3),
        purchaserCountry VARCHAR(50),
        purchaserPostalCode VARCHAR(7),
        purchaserPhoneNumber VARCHAR(30),
        purchaserEmail VARCHAR(100),
        purchaserRelationship VARCHAR(50),
        funeralHomeId INTEGER,
        funeralDirectorName VARCHAR(100),
        funeralDate INTEGER CHECK (funeralDate > 0),
        funeralTime INTEGER CHECK (funeralTime >= 0),
        committalTypeId INTEGER,
        directionOfArrival VARCHAR(2),
        recordCreate_username VARCHAR(30) NOT NULL,
        recordCreate_timeMillis INTEGER NOT NULL,
        recordUpdate_username VARCHAR(30) NOT NULL,
        recordUpdate_timeMillis INTEGER NOT NULL,
        recordDelete_username VARCHAR(30),
        recordDelete_timeMillis INTEGER,
        FOREIGN KEY (burialSiteId) REFERENCES BurialSites (burialSiteId),
        FOREIGN KEY (contractTypeId) REFERENCES ContractTypes (contractTypeId),
        FOREIGN KEY (funeralHomeId) REFERENCES FuneralHomes (funeralHomeId),
        FOREIGN KEY (committalTypeId) REFERENCES CommittalTypes (committalTypeId)
      )
    `)

    database.exec(/* sql */ `
      INSERT INTO
        Contracts_new
      SELECT
        contractId,
        contractNumber,
        contractTypeId,
        burialSiteId,
        contractStartDate,
        contractEndDate,
        purchaserName,
        purchaserAddress1,
        purchaserAddress2,
        purchaserCity,
        purchaserProvince,
        purchaserCountry,
        purchaserPostalCode,
        purchaserPhoneNumber,
        purchaserEmail,
        purchaserRelationship,
        funeralHomeId,
        funeralDirectorName,
        funeralDate,
        funeralTime,
        committalTypeId,
        directionOfArrival,
        recordCreate_username,
        recordCreate_timeMillis,
        recordUpdate_username,
        recordUpdate_timeMillis,
        recordDelete_username,
        recordDelete_timeMillis
      FROM
        Contracts
    `)

    database.exec('DROP TABLE Contracts')
    database.exec('ALTER TABLE Contracts_new RENAME TO Contracts')

    database.exec(/* sql */ `
      CREATE TABLE ContractInterments_new (
        contractId INTEGER NOT NULL,
        intermentNumber INTEGER NOT NULL,
        deceasedName VARCHAR(200) NOT NULL,
        isCremated bit NOT NULL DEFAULT 0,
        deceasedAddress1 VARCHAR(50) NOT NULL,
        deceasedAddress2 VARCHAR(50) NOT NULL,
        deceasedCity VARCHAR(20) NOT NULL,
        deceasedProvince VARCHAR(3) NOT NULL,
        deceasedCountry VARCHAR(50) NOT NULL,
        deceasedPostalCode VARCHAR(7) NOT NULL,
        birthDate INTEGER,
        birthPlace VARCHAR(100),
        deathDate INTEGER,
        deathPlace VARCHAR(100),
        deathAge INTEGER,
        deathAgePeriod VARCHAR(10),
        intermentContainerTypeId INTEGER,
        intermentDepthId INTEGER,
        findagraveMemorialId INTEGER,
        recordCreate_username VARCHAR(30) NOT NULL,
        recordCreate_timeMillis INTEGER NOT NULL,
        recordUpdate_username VARCHAR(30) NOT NULL,
        recordUpdate_timeMillis INTEGER NOT NULL,
        recordDelete_username VARCHAR(30),
        recordDelete_timeMillis INTEGER,
        PRIMARY KEY (contractId, intermentNumber),
        FOREIGN KEY (contractId) REFERENCES Contracts (contractId),
        FOREIGN KEY (intermentContainerTypeId) REFERENCES IntermentContainerTypes (intermentContainerTypeId),
        FOREIGN KEY (intermentDepthId) REFERENCES IntermentDepths (intermentDepthId)
      ) WITHOUT rowid
    `)

    database.exec(/* sql */ `
      INSERT INTO
        ContractInterments_new
      SELECT
        contractId,
        intermentNumber,
        deceasedName,
        isCremated,
        deceasedAddress1,
        deceasedAddress2,
        deceasedCity,
        deceasedProvince,
        deceasedCountry,
        deceasedPostalCode,
        birthDate,
        birthPlace,
        deathDate,
        deathPlace,
        deathAge,
        deathAgePeriod,
        intermentContainerTypeId,
        intermentDepthId,
        findagraveMemorialId,
        recordCreate_username,
        recordCreate_timeMillis,
        recordUpdate_username,
        recordUpdate_timeMillis,
        recordDelete_username,
        recordDelete_timeMillis
      FROM
        ContractInterments
    `)

    database.exec('DROP TABLE ContractInterments')
    database.exec(
      'ALTER TABLE ContractInterments_new RENAME TO ContractInterments'
    )

    database.exec(`PRAGMA user_version = ${newVersion}`)
    database.exec('COMMIT')
  } catch (error) {
    database.exec('ROLLBACK')
    throw error
  } finally {
    if (foreignKeysEnabled) {
      database.exec('PRAGMA foreign_keys = ON')
    }
  }

  debug(`Updated ${sunriseDatabasePath} to database user version ${newVersion}`)

  return newVersion
}
