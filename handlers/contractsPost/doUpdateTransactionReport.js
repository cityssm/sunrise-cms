import { debuglog } from 'node:util';
import updateContractTransactionDetails from '../../database/updateContractTransactionDetails.js';
import { DEBUG_NAMESPACE } from '../../debug.config.js';
import { getDatabaseConnection } from '../../helpers/database.helpers.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:handlers:contracts:doUpdateTransactionReport`);
export default function handler(request, response) {
    const database = getDatabaseConnection();
    try {
        const success = updateContractTransactionDetails(request.body, request.session.user, database);
        response.json(success
            ? { success }
            : {
                success: false,
                errorMessage: 'Transaction not found.'
            });
    }
    catch (error) {
        debug(JSON.stringify(error, undefined, 2));
        response
            .status(500)
            .json({ success: false, errorMessage: 'Database error.' });
    }
    finally {
        database.close();
    }
}
