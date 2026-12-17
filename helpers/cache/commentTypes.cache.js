import getCommentTypesFromDatabase from '../../database/getCommentTypes.js';
const cache = {
    commentTypes: undefined
};
export function getCachedCommentTypes(shouldIncludeDeletedRecords = false, connectedDatabase) {
    if (shouldIncludeDeletedRecords) {
        return getCommentTypesFromDatabase(shouldIncludeDeletedRecords, connectedDatabase);
    }
    cache.commentTypes ??= getCommentTypesFromDatabase(shouldIncludeDeletedRecords, connectedDatabase);
    return cache.commentTypes;
}
export function clearCommentTypesCache() {
    cache.commentTypes = undefined;
}
