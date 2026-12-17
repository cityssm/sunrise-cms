import { debuglog } from 'node:util';
import getFuneralHomeComments from '../../database/getFuneralHomeComments.js';
import updateFuneralHomeComment from '../../database/updateFuneralHomeComment.js';
import { DEBUG_NAMESPACE } from '../../debug.config.js';
import { getDatabaseConnection } from '../../helpers/database.helpers.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:handlers:funeralHomes:doUpdateFuneralHomeComment`);
export default function handler(request, response) {
    let database;
    try {
        database = getDatabaseConnection();
        const success = updateFuneralHomeComment(request.body, request.session.user, database);
        if (!success) {
            response
                .status(400)
                .json({ errorMessage: 'Comment not found', success: false });
            return;
        }
        const funeralHomeComments = getFuneralHomeComments(request.body.funeralHomeId, database);
        response.json({
            success,
            funeralHomeComments
        });
    }
    catch (error) {
        debug(JSON.stringify(error, undefined, 2));
        response
            .status(500)
            .json({ errorMessage: 'Database error', success: false });
    }
    finally {
        database?.close();
    }
}
