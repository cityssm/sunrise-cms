import type { DatabaseSync } from 'node:sqlite'

import getObjectDifference from '@cityssm/object-difference'

import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'

function normalizeThumbnailValue(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'on'
}

export default function updateBurialSiteAttachment(
  burialSiteAttachmentId: number | string,
  attachment: {
    attachmentDetails?: string
    attachmentTitle?: string

    isThumbnail?: unknown
  },
  user: User,
  connectedDatabase?: DatabaseSync
): boolean {
  const database = connectedDatabase ?? getDatabaseConnection()

  const rightNowMillis = Date.now()
  const isThumbnail = normalizeThumbnailValue(attachment.isThumbnail)

  const recordBefore = isAuditLoggingEnabled
    ? database
        .prepare(/* sql */ `
          SELECT
            *
          FROM
            BurialSiteAttachments
          WHERE
            burialSiteAttachmentId = ?
            AND recordDelete_timeMillis IS NULL
        `)
        .get(burialSiteAttachmentId)
    : undefined

  const existingAttachment = database
    .prepare(/* sql */ `
      SELECT
        burialSiteId
      FROM
        BurialSiteAttachments
      WHERE
        burialSiteAttachmentId = ?
        AND recordDelete_timeMillis IS NULL
    `)
    .get(burialSiteAttachmentId) as { burialSiteId: number | string } | undefined

  if (existingAttachment === undefined) {
    if (connectedDatabase === undefined) {
      database.close()
    }

    return false
  }

  const burialSiteId = existingAttachment.burialSiteId

  if (isThumbnail) {
    database
      .prepare(/* sql */ `
        UPDATE BurialSiteAttachments
        SET
          isThumbnail = 0,
          recordUpdate_username = ?,
          recordUpdate_timeMillis = ?
        WHERE
          burialSiteId = ?
          AND recordDelete_timeMillis IS NULL
          AND burialSiteAttachmentId <> ?
          AND isThumbnail = 1
      `)
      .run(user.username, rightNowMillis, burialSiteId, burialSiteAttachmentId)
  }

  const result = database
    .prepare(/* sql */ `
      UPDATE BurialSiteAttachments
      SET
        attachmentTitle = ?,
        attachmentDetails = ?,
        isThumbnail = ?,
        recordUpdate_username = ?,
        recordUpdate_timeMillis = ?
      WHERE
        burialSiteAttachmentId = ?
        AND recordDelete_timeMillis IS NULL
    `)
    .run(
      attachment.attachmentTitle ?? '',
      attachment.attachmentDetails ?? '',
      isThumbnail ? 1 : 0,
      user.username,
      rightNowMillis,
      burialSiteAttachmentId
    )

  if (
    isAuditLoggingEnabled &&
    recordBefore !== undefined &&
    result.changes > 0
  ) {
    const recordAfter = database
      .prepare(/* sql */ `
        SELECT
          *
        FROM
          BurialSiteAttachments
        WHERE
          burialSiteAttachmentId = ?
      `)
      .get(burialSiteAttachmentId)

    const differences = getObjectDifference(recordBefore, recordAfter)

    if (differences.length > 0) {
      createAuditLogEntries(
        {
          mainRecordId: burialSiteId,
          mainRecordType: 'burialSite',
          recordIndex: burialSiteAttachmentId,
          updateTable: 'BurialSiteAttachments'
        },
        differences,
        user,
        database
      )
    }
  }

  if (connectedDatabase === undefined) {
    database.close()
  }

  return result.changes > 0
}
