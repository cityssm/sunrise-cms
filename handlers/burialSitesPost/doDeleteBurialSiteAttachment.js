import { deleteRecord } from '../../database/deleteRecord.js';
import getBurialSite from '../../database/getBurialSite.js';
import getBurialSiteAttachment from '../../database/getBurialSiteAttachment.js';
import getBurialSiteAttachments from '../../database/getBurialSiteAttachments.js';
export default async function handler(request, response) {
    const burialSiteAttachmentId = Math.trunc(Number(request.body.burialSiteAttachmentId));
    const attachment = getBurialSiteAttachment(burialSiteAttachmentId);
    if (attachment === undefined) {
        response.json({
            errorMessage: 'Attachment not found.',
            success: false
        });
        return;
    }
    const burialSiteId = attachment.burialSiteId;
    const burialSite = await getBurialSite(burialSiteId);
    if (burialSite === undefined) {
        response.json({
            errorMessage: 'Burial site not found.',
            success: false
        });
        return;
    }
    try {
        const success = deleteRecord('BurialSiteAttachments', burialSiteAttachmentId, request.session.user);
        if (!success) {
            response.json({
                errorMessage: 'Failed to delete attachment.',
                success: false
            });
            return;
        }
        const burialSiteAttachments = getBurialSiteAttachments(burialSiteId);
        response.json({
            success: true,
            burialSiteAttachments
        });
    }
    catch (error) {
        response.json({
            errorMessage: error.message,
            success: false
        });
    }
}
