import { getDatabaseConnection } from '../helpers/database.helpers.js';
export default function getBurialSiteAttachments(burialSiteId, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection(true);
    const attachments = database
        .prepare(`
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
        .all(burialSiteId);
    if (connectedDatabase === undefined) {
        database.close();
    }
    return attachments;
}
