import type { DatabaseSync } from 'node:sqlite'

import { getDatabaseConnection } from '../helpers/database.helpers.js'
import type { BurialSiteAttachment } from '../types/record.types.js'

export default function getBurialSiteAttachment(
  burialSiteAttachmentId: number | string,
  connectedDatabase?: DatabaseSync
): BurialSiteAttachment | undefined {
  const database = connectedDatabase ?? getDatabaseConnection()

  const attachment = database
    .prepare(/* sql */ `
      SELECT
        burialSiteAttachmentId,
        burialSiteId,
        attachmentTitle,
        attachmentDetails,
        fileName,
        filePath,
        isThumbnail,
        recordCreate_timeMillis
      FROM
        BurialSiteAttachments
      WHERE
        recordDelete_timeMillis IS NULL
        AND burialSiteAttachmentId = ?
    `)
    .get(burialSiteAttachmentId) as unknown as BurialSiteAttachment

  if (connectedDatabase === undefined) {
    database.close()
  }

  return attachment
}
