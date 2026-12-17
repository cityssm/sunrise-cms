import getContractTransactionReport from '../../database/getContractTransactionReport.js';
export default function handler(request, response) {
    const result = getContractTransactionReport({
        ...request.body,
        receiptNumberIsBlank: request.body.receiptNumberIsBlank === true ||
            request.body.receiptNumberIsBlank === 'true' ||
            request.body.receiptNumberIsBlank === '1'
    }, {
        limit: request.body.limit,
        offset: request.body.offset
    });
    const requestedOffset = Number(request.body.offset);
    response.json({
        transactions: result.transactions,
        count: result.count,
        offset: Number.isFinite(requestedOffset) && requestedOffset >= 0
            ? Math.trunc(requestedOffset)
            : 0
    });
}
