import { moveRecordDown, moveRecordDownToBottom } from '../../database/moveRecord.js';
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js';
export default function handler(request, response) {
    const success = request.body.moveToEnd === '1'
        ? moveRecordDownToBottom('CommentTypes', request.body.commentTypeId)
        : moveRecordDown('CommentTypes', request.body.commentTypeId);
    const commentTypes = getCachedCommentTypes();
    response.json({
        commentTypes,
        success
    });
}
