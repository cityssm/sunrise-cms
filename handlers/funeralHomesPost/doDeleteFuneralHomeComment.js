import { debuglog } from 'node:util';
import { deleteRecord } from '../../database/deleteRecord.js';
import getFuneralHomeComments from '../../database/getFuneralHomeComments.js';
import { DEBUG_NAMESPACE } from '../../debug.config.js';
import { getDatabaseConnection } from '../../helpers/database.helpers.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:handlers:funeralHomes:doDeleteFuneralHomeComment`);
export default function handler(request, response) {
    let database;
    try {
        database = getDatabaseConnection();
        const success = deleteRecord('FuneralHomeComments', request.body.funeralHomeCommentId, request.session.user, database);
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
