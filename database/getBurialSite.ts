import type { DatabaseSync } from 'node:sqlite'

import { getDatabaseConnection } from '../helpers/database.helpers.js'
import type { BurialSite } from '../types/record.types.js'

import getBurialSiteAttachments from './getBurialSiteAttachments.js'
import getBurialSiteComments from './getBurialSiteComments.js'
import getBurialSiteFields from './getBurialSiteFields.js'
import getContracts from './getContracts.js'

export default async function getBurialSite(
  burialSiteId: number | string,
  shouldIncludeDeletedRecords = false,
  connectedDatabase?: DatabaseSync
): Promise<BurialSite | undefined> {
  return _getBurialSite(
    'burialSiteId',
    burialSiteId,
    shouldIncludeDeletedRecords,
    connectedDatabase
  )
}

export async function getBurialSiteByBurialSiteName(
  burialSiteName: string,
  shouldIncludeDeletedRecords = false,
  connectedDatabase?: DatabaseSync
): Promise<BurialSite | undefined> {
  return _getBurialSite(
    'burialSiteName',
    burialSiteName,
    shouldIncludeDeletedRecords,
    connectedDatabase
  )
}

async function _getBurialSite(
  keyColumn: 'burialSiteId' | 'burialSiteName',
  burialSiteIdOrName: number | string,
  shouldIncludeDeletedRecords = false,
  connectedDatabase?: DatabaseSync
): Promise<BurialSite | undefined> {
  const database = connectedDatabase ?? getDatabaseConnection()

  const burialSite = database
    .prepare(/* sql */ `
      SELECT
        b.burialSiteId,
        b.burialSiteTypeId,
        t.burialSiteType,
        b.burialSiteNameSegment1,
        b.burialSiteNameSegment2,
        b.burialSiteNameSegment3,
        b.burialSiteNameSegment4,
        b.burialSiteNameSegment5,
        b.burialSiteName,
        b.burialSiteStatusId,
        s.burialSiteStatus,
        b.bodyCapacity,
        b.crematedCapacity,
        t.bodyCapacityMax,
        t.crematedCapacityMax,
        b.cemeteryId,
        c.cemeteryName,
        c.cemeteryKey,
        c.cemeteryLatitude,
        c.cemeteryLongitude,
        c.cemeterySvg,
        b.cemeterySvgId,
        b.burialSiteLatitude,
        b.burialSiteLongitude,
        b.recordCreate_username,
        b.recordCreate_timeMillis,
        b.recordUpdate_username,
        b.recordUpdate_timeMillis,
        b.recordDelete_username,
        b.recordDelete_timeMillis
      FROM
        BurialSites b
        LEFT JOIN BurialSiteTypes t ON b.burialSiteTypeId = t.burialSiteTypeId
        LEFT JOIN BurialSiteStatuses s ON b.burialSiteStatusId = s.burialSiteStatusId
        LEFT JOIN Cemeteries c ON b.cemeteryId = c.cemeteryId
      WHERE
        b.${keyColumn} = ? ${shouldIncludeDeletedRecords
          ? ''
          : ' AND b.recordDelete_timeMillis IS NULL '}
      ORDER BY
        b.burialSiteId
    `)
    .get(burialSiteIdOrName) as BurialSite | undefined

  if (burialSite !== undefined) {
    const contracts = await getContracts(
      {
        burialSiteId: burialSite.burialSiteId
      },
      {
        limit: -1,
        offset: 0,

        includeFees: false,
        includeInterments: true,
        includeTransactions: false
      },
      database
    )

    burialSite.contracts = contracts.contracts

    burialSite.burialSiteFields = getBurialSiteFields(
      burialSite.burialSiteId,
      database
    )

    burialSite.burialSiteComments = getBurialSiteComments(
      burialSite.burialSiteId,
      database
    )

    burialSite.burialSiteAttachments = getBurialSiteAttachments(
      burialSite.burialSiteId,
      database
    )
  }

  if (connectedDatabase === undefined) {
    database.close()
  }

  return burialSite
}
