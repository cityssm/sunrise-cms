import getBurialSite from '../../database/getBurialSite.js';
import getBurialSiteAttachment from '../../database/getBurialSiteAttachment.js';
import getBurialSiteAttachments from '../../database/getBurialSiteAttachments.js';
import updateBurialSiteAttachment from '../../database/updateBurialSiteAttachment.js';
export default async function handler(request, response) {
    const burialSiteAttachmentId = Math.trunc(Number(request.body.burialSiteAttachmentId));
    const attachment = getBurialSiteAttachment(burialSiteAttachmentId);
    if (attachment === undefined) {
        response.json({
            success: false,
            errorMessage: 'Attachment not found.'
        });
        return;
    }
    const burialSiteId = attachment.burialSiteId;
    const burialSite = await getBurialSite(burialSiteId);
    if (burialSite === undefined) {
        response.json({
            success: false,
            errorMessage: 'Burial site not found.'
        });
        return;
    }
    try {
        const success = updateBurialSiteAttachment(burialSiteAttachmentId, {
            attachmentDetails: request.body.attachmentDetails ?? '',
            attachmentTitle: request.body.attachmentTitle ?? '',
            isThumbnail: request.body.isThumbnail ?? ''
        }, request.session.user);
        if (!success) {
            response.json({
                success: false,
                errorMessage: 'Failed to update attachment.'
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
            success: false,
            errorMessage: error.message
        });
    }
}
