import { deleteRecord } from '../../database/deleteRecord.js';
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js';
export default function handler(request, response) {
    const success = deleteRecord('CommentTypes', request.body.commentTypeId, request.session.user);
    response.json({
        commentTypes: getCachedCommentTypes(),
        success
    });
}
