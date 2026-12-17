import addCommentType from '../../database/addCommentType.js';
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js';
import { toBoolean } from '../../helpers/data.helpers.js';
export default function handler(request, response) {
    const commentTypeId = addCommentType(request.body.commentType, request.body.orderNumber ?? -1, toBoolean(request.body.canCommentOnBurialSites), toBoolean(request.body.canCommentOnFuneralHomes), toBoolean(request.body.canCommentOnContracts), toBoolean(request.body.canCommentOnWorkOrders), request.session.user);
    response.json({
        commentTypeId,
        commentTypes: getCachedCommentTypes()
    });
}
