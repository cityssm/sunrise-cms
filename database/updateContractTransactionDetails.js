import { dateIntegerToString, timeIntegerToString } from '@cityssm/utils-datetime';
import updateContractTransaction from './updateContractTransaction.js';
export default function updateContractTransactionDetails(updateForm, user, database) {
    const transaction = database
        .prepare(`
      SELECT
        transactionAmount,
        transactionDate,
        transactionTime
      FROM
        ContractTransactions
      WHERE
        recordDelete_timeMillis IS NULL
        AND contractId = ?
        AND transactionIndex = ?
    `)
        .get(updateForm.contractId, updateForm.transactionIndex);
    if (transaction === undefined) {
        return false;
    }
    return updateContractTransaction({
        ...updateForm,
        transactionAmount: transaction.transactionAmount,
        transactionDateString: dateIntegerToString(transaction.transactionDate),
        transactionTimeString: timeIntegerToString(transaction.transactionTime)
    }, user, database);
}
