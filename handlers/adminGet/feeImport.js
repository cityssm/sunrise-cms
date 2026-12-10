export default function handler(_request, response) {
    response.render('admin/feeImport', {
        headTitle: 'Fee Import',
        rows: []
    });
}
