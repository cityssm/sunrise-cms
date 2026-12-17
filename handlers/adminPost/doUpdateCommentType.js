import updateCommentType from '../../database/updateCommentType.js';
import { getCachedCommentTypes } from '../../helpers/cache/commentTypes.cache.js';
import { toBoolean } from '../../helpers/data.helpers.js';
export default function handler(request, response) {
    const success = updateCommentType(request.body.commentTypeId, request.body.commentType, {
        canCommentOnBurialSites: toBoolean(request.body.canCommentOnBurialSites),
        canCommentOnContracts: toBoolean(request.body.canCommentOnContracts),
        canCommentOnFuneralHomes: toBoolean(request.body.canCommentOnFuneralHomes),
        canCommentOnWorkOrders: toBoolean(request.body.canCommentOnWorkOrders)
    }, request.session.user);
    response.json({
        commentTypes: getCachedCommentTypes(),
        success
    });
}
