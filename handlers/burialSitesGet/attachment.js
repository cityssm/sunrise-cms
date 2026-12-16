import path from 'node:path';
import process from 'node:process';
import getBurialSiteAttachment from '../../database/getBurialSiteAttachment.js';
export default function handler(request, response) {
    const burialSiteAttachment = getBurialSiteAttachment(request.params.attachmentId);
    if (burialSiteAttachment === undefined) {
        response.status(404).send();
        return;
    }
    response.sendFile(path.join(burialSiteAttachment.filePath ?? '', burialSiteAttachment.fileName), {
        headers: {
            'Content-Disposition': `${request.query.inline === '1' ? 'inline' : 'attachment'}; filename="${burialSiteAttachment.fileName}"`
        },
        root: process.cwd()
    });
}
