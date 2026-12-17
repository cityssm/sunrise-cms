import addCommentType from '../../database/addCommentType.js';
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js';
import { toBoolean } from '../../helpers/data.helpers.js';
export default function handler(request, response) {
    const commentTypeId = addCommentType(request.body.commentType, {
        canCommentOnBurialSites: toBoolean(request.body.canCommentOnBurialSites),
        canCommentOnContracts: toBoolean(request.body.canCommentOnContracts),
        canCommentOnFuneralHomes: toBoolean(request.body.canCommentOnFuneralHomes),
        canCommentOnWorkOrders: toBoolean(request.body.canCommentOnWorkOrders)
    }, request.body.orderNumber ?? -1, request.session.user);
    response.json({
        commentTypeId,
        commentTypes: getCachedCommentTypes()
    });
}
