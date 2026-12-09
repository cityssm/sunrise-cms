import addBurialSiteAttachment from '../../database/addBurialSiteAttachment.js';
import getBurialSite from '../../database/getBurialSite.js';
import getBurialSiteAttachments from '../../database/getBurialSiteAttachments.js';
import { writeAttachment } from '../../helpers/attachments.helpers.js';
export default async function handler(request, response) {
    const { file } = request;
    if (file === undefined) {
        response.json({
            success: false,
            errorMessage: 'No file uploaded.'
        });
        return;
    }
    const burialSiteId = Math.trunc(Number(request.body.burialSiteId));
    const burialSite = await getBurialSite(burialSiteId);
    if (burialSite === undefined) {
        response.json({
            success: false,
            errorMessage: 'Burial site not found.'
        });
        return;
    }
    try {
        const { fileName, filePath } = await writeAttachment(file.originalname, file.buffer);
        const attachmentId = addBurialSiteAttachment({
            burialSiteId,
            attachmentDetails: request.body.attachmentDetails ?? '',
            attachmentTitle: request.body.attachmentTitle ?? file.originalname,
            fileName,
            filePath,
            isThumbnail: request.body.isThumbnail ?? ''
        }, request.session.user);
        const burialSiteAttachments = getBurialSiteAttachments(burialSiteId);
        response.json({
            success: true,
            attachmentId,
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
