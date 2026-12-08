import type { DatabaseSync } from 'node:sqlite'

import { isAuditLoggingEnabled } from '../helpers/config.helpers.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'

import createAuditLogEntries from './createAuditLogEntries.js'

function normalizeThumbnailValue(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'on'
}

export default function addBurialSiteAttachment(
  attachment: {
    burialSiteId: number | string

    attachmentDetails?: string
    attachmentTitle?: string

    fileName: string
    filePath: string

    isThumbnail?: unknown
  },
  user: User,
  connectedDatabase?: DatabaseSync
): number {
  const database = connectedDatabase ?? getDatabaseConnection()

  const rightNowMillis = Date.now()
  const isThumbnail = normalizeThumbnailValue(attachment.isThumbnail)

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
          AND isThumbnail = 1
      `)
      .run(user.username, rightNowMillis, attachment.burialSiteId)
  }

  const result = database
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
      VALUES
        (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      attachment.burialSiteId,
      attachment.attachmentTitle ?? attachment.fileName,
      attachment.attachmentDetails ?? '',
      attachment.fileName,
      attachment.filePath,
      isThumbnail ? 1 : 0,
      user.username,
      rightNowMillis,
      user.username,
      rightNowMillis
    )

  if (isAuditLoggingEnabled) {
    const recordAfter = database
      .prepare(/* sql */ `
        SELECT
          *
        FROM
          BurialSiteAttachments
        WHERE
          burialSiteAttachmentId = ?
      `)
      .get(result.lastInsertRowid)

    createAuditLogEntries(
      {
        mainRecordId: attachment.burialSiteId,
        mainRecordType: 'burialSite',
        recordIndex: String(result.lastInsertRowid),
        updateTable: 'BurialSiteAttachments'
      },
      [
        {
          property: '*',
          type: 'created',

          from: undefined,
          to: recordAfter
        }
      ],
      user,
      database
    )
  }

  if (connectedDatabase === undefined) {
    database.close()
  }

  return result.lastInsertRowid as number
}
