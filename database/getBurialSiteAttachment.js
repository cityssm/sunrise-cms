import { getDatabaseConnection } from '../helpers/database.helpers.js';
export default function getBurialSiteAttachment(burialSiteAttachmentId, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const attachment = database
        .prepare(`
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
        .get(burialSiteAttachmentId);
    if (connectedDatabase === undefined) {
        database.close();
    }
    return attachment;
}
