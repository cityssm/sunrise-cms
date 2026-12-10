import importFees from '../../database/importFees.js';
import { getDatabaseConnection } from '../../helpers/database.helpers.js';
import { validateFeeImportRow } from '../../helpers/feeImport.helpers.js';
export default function handler(request, response) {
    const body = request.body;
    const submittedRows = Array.isArray(body.rows)
        ? body.rows
        : [];
    const rows = submittedRows.map((row) => validateFeeImportRow(row));
    if (rows.every((row) => row.skip ?? false) ||
        rows.some((row) => !(row.skip ?? false) && row.errors.length > 0)) {
        response.status(400).json({
            errorMessage: 'Include at least one row and correct or skip all rows with errors before importing.',
            rows,
            success: false
        });
        return;
    }
    const database = getDatabaseConnection();
    try {
        importFees(rows, body.deleteExistingFees === true || body.deleteExistingFees === '1', request.session.user, database);
        response.redirect(`${response.locals.urlPrefix}/admin/fees`);
    }
    finally {
        database.close();
    }
}
