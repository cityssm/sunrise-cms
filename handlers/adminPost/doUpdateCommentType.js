import updateCommentType from '../../database/updateCommentType.js';
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js';
function toBoolean(value) {
    return value === '1' || value === 1 || value === true;
}
export default function handler(request, response) {
    const success = updateCommentType(request.body.commentTypeId, request.body.commentType, toBoolean(request.body.canCommentOnBurialSites), toBoolean(request.body.canCommentOnFuneralHomes), toBoolean(request.body.canCommentOnContracts), toBoolean(request.body.canCommentOnWorkOrders), request.session.user);
    const commentTypes = getCachedCommentTypes();
    response.json({
        commentTypes,
        success
    });
}
