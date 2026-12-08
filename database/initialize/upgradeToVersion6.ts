import path from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { debuglog } from 'node:util'

import { DEBUG_NAMESPACE } from '../../debug.config.js'
import { getConfigProperty } from '../../helpers/config.helpers.js'
import { sunriseDatabasePath } from '../../helpers/database.helpers.js'

import { hasTableColumn } from './helpers.js'

const debug = debuglog(`${DEBUG_NAMESPACE}:database:upgradeToVersion6`)

export default function upgradeToVersion6(database: DatabaseSync): 6 {
  const newVersion = 6

  const foreignKeysEnabled =
    (database.prepare('PRAGMA foreign_keys').get() as { foreign_keys: number })
      .foreign_keys === 1

  if (foreignKeysEnabled) {
    database.exec('PRAGMA foreign_keys = OFF')
  }

  try {
    database.exec('BEGIN')

    database.exec(/* sql */ `
      CREATE TABLE IF NOT EXISTS BurialSiteAttachments (
        burialSiteAttachmentId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
        burialSiteId INTEGER NOT NULL,
        attachmentTitle VARCHAR(100) NOT NULL,
        attachmentDetails TEXT,
        fileName VARCHAR(100) NOT NULL,
        filePath VARCHAR(500) NOT NULL,
        isThumbnail bit NOT NULL DEFAULT 0,
        recordCreate_username VARCHAR(30) NOT NULL,
        recordCreate_timeMillis INTEGER NOT NULL,
        recordUpdate_username VARCHAR(30) NOT NULL,
        recordUpdate_timeMillis INTEGER NOT NULL,
        recordDelete_username VARCHAR(30),
        recordDelete_timeMillis INTEGER,
        FOREIGN KEY (burialSiteId) REFERENCES BurialSites (burialSiteId)
      )
    `)

    if (hasTableColumn(database, 'BurialSites', 'burialSiteImage')) {
      const burialSiteImagesPath = path.join(
        getConfigProperty('settings.customizationsPath'),
        'public-internal',
        'images',
        'burialSites'
      )

      const rightNowMillis = Date.now()

      database
        .prepare(/* sql */ `
          INSERT INTO
            BurialSiteAttachments (
              burialSiteId,
              attachmentTitle,
              attachmentDetails,
              fileName,
              filePath,
              isThumbnail,
              recordCreate_username,
              recordCreate_timeMillis,
              recordUpdate_username,
              recordUpdate_timeMillis
            )
          SELECT
            burialSiteId,
            burialSiteImage,
            '',
            burialSiteImage,
            ?,
            1,
            recordUpdate_username,
            ?,
            recordUpdate_username,
            ?
          FROM
            BurialSites
          WHERE
            burialSiteImage <> ''
            AND recordDelete_timeMillis IS NULL
        `)
        .run(burialSiteImagesPath, rightNowMillis, rightNowMillis)

      database.exec(/* sql */ `
        CREATE TABLE BurialSites_new (
          burialSiteId INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
          burialSiteTypeId INTEGER NOT NULL,
          burialSiteNameSegment1 VARCHAR(20) NOT NULL,
          burialSiteNameSegment2 VARCHAR(20) NOT NULL,
          burialSiteNameSegment3 VARCHAR(20) NOT NULL,
          burialSiteNameSegment4 VARCHAR(20) NOT NULL,
          burialSiteNameSegment5 VARCHAR(20) NOT NULL,
          burialSiteName VARCHAR(200) NOT NULL,
          bodyCapacity smallint,
          crematedCapacity smallint,
          cemeteryId INTEGER,
          cemeterySvgId VARCHAR(100),
          burialSiteLatitude DECIMAL(10, 8) CHECK (burialSiteLatitude BETWEEN -90 AND 90),
          burialSiteLongitude DECIMAL(11, 8) CHECK (burialSiteLongitude BETWEEN -180 AND 180),
          burialSiteStatusId INTEGER,
          recordCreate_username VARCHAR(30) NOT NULL,
          recordCreate_timeMillis INTEGER NOT NULL,
          recordUpdate_username VARCHAR(30) NOT NULL,
          recordUpdate_timeMillis INTEGER NOT NULL,
          recordDelete_username VARCHAR(30),
          recordDelete_timeMillis INTEGER,
          FOREIGN KEY (burialSiteTypeId) REFERENCES BurialSiteTypes (burialSiteTypeId),
          FOREIGN KEY (cemeteryId) REFERENCES Cemeteries (cemeteryId),
          FOREIGN KEY (burialSiteStatusId) REFERENCES BurialSiteStatuses (burialSiteStatusId),
          UNIQUE (
            cemeteryId,
            burialSiteNameSegment1,
            burialSiteNameSegment2,
            burialSiteNameSegment3,
            burialSiteNameSegment4,
            burialSiteNameSegment5
          )
        )
      `)

      database.exec(/* sql */ `
        INSERT INTO
          BurialSites_new
        SELECT
          burialSiteId,
          burialSiteTypeId,
          burialSiteNameSegment1,
          burialSiteNameSegment2,
          burialSiteNameSegment3,
          burialSiteNameSegment4,
          burialSiteNameSegment5,
          burialSiteName,
          bodyCapacity,
          crematedCapacity,
          cemeteryId,
          cemeterySvgId,
          burialSiteLatitude,
          burialSiteLongitude,
          burialSiteStatusId,
          recordCreate_username,
          recordCreate_timeMillis,
          recordUpdate_username,
          recordUpdate_timeMillis,
          recordDelete_username,
          recordDelete_timeMillis
        FROM
          BurialSites
      `)

      database.exec('DROP TABLE BurialSites')
      database.exec('ALTER TABLE BurialSites_new RENAME TO BurialSites')

      database.exec(/* sql */ `
        CREATE INDEX IF NOT EXISTS idx_BurialSites_cemeteryId_parentId ON BurialSites (cemeteryId, recordDelete_timeMillis)
      `)
    }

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
