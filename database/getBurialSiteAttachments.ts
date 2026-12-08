import type { DatabaseSync } from 'node:sqlite'

import { getDatabaseConnection } from '../helpers/database.helpers.js'
import type { BurialSiteAttachment } from '../types/record.types.js'

export default function getBurialSiteAttachments(
  burialSiteId: number | string,
  connectedDatabase?: DatabaseSync
): BurialSiteAttachment[] {
  const database = connectedDatabase ?? getDatabaseConnection(true)

  const attachments = database
    .prepare(/* sql */ `
      SELECT
        burialSiteAttachmentId,
        attachmentTitle,
        attachmentDetails,
        fileName,
        isThumbnail,
        recordCreate_timeMillis
      FROM
        BurialSiteAttachments
      WHERE
        recordDelete_timeMillis IS NULL
        AND burialSiteId = ?
      ORDER BY
        isThumbnail DESC,
        burialSiteAttachmentId
    `)
    .all(burialSiteId) as unknown as BurialSiteAttachment[]

  if (connectedDatabase === undefined) {
    database.close()
  }

  return attachments
}
