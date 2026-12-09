import { parseFeeImportCsv } from '../../helpers/feeImport.helpers.js';
export default function handler(request, response) {
    const { file } = request;
    if (file === undefined) {
        response.status(400).json({
            errorMessage: 'Please choose a CSV file to upload.',
            success: false
        });
        return;
    }
    const rows = parseFeeImportCsv(file.buffer.toString('utf8'));
    response.json({
        rows,
        success: true
    });
}
