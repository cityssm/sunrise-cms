export default function getValidCommentTypeId(commentTypeId, areaColumn, database) {
    const parsedCommentTypeId = Number(commentTypeId);
    if (!Number.isSafeInteger(parsedCommentTypeId) || parsedCommentTypeId <= 0) {
        return null;
    }
    const result = database
        .prepare(`
      SELECT
        commentTypeId
      FROM
        CommentTypes
      WHERE
        commentTypeId = ?
        AND ${areaColumn} = 1
        AND recordDelete_timeMillis IS NULL
    `)
        .get(parsedCommentTypeId);
    return result?.commentTypeId ?? null;
}
