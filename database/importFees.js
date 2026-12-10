import addFee from './addFee.js';
import addFeeCategory from './addFeeCategory.js';
import { deleteRecord } from './deleteRecord.js';
export default function importFees(rows, shouldDeleteExistingFees, user, database) {
    const importedRows = rows.filter((row) => !(row.skip ?? false));
    database.exec('BEGIN');
    try {
        if (shouldDeleteExistingFees) {
            const activeFees = database
                .prepare('SELECT feeId FROM Fees WHERE recordDelete_timeMillis IS NULL')
                .all();
            for (const fee of activeFees) {
                deleteRecord('Fees', fee.feeId, user, database);
            }
            const activeFeeCategories = database
                .prepare('SELECT feeCategoryId FROM FeeCategories WHERE recordDelete_timeMillis IS NULL')
                .all();
            for (const feeCategory of activeFeeCategories) {
                deleteRecord('FeeCategories', feeCategory.feeCategoryId, user, database);
            }
        }
        const categoryIds = new Map();
        let categoryOrderNumber = shouldDeleteExistingFees
            ? 0
            : database
                .prepare(`
              SELECT
                IFNULL(MAX(orderNumber), -1) + 1 AS orderNumber
              FROM
                FeeCategories
              WHERE
                recordDelete_timeMillis IS NULL
            `)
                .get().orderNumber;
        for (const row of importedRows) {
            let feeCategoryId = categoryIds.get(row.feeCategory);
            if (feeCategoryId === undefined) {
                feeCategoryId = addFeeCategory({
                    feeCategory: row.feeCategory,
                    isGroupedFee: row.isGroupedFee === '1' ? '1' : undefined,
                    orderNumber: categoryOrderNumber
                }, user, database);
                categoryIds.set(row.feeCategory, feeCategoryId);
                categoryOrderNumber += 1;
            }
            addFee({
                burialSiteTypeId: '',
                contractTypeId: '',
                feeAccount: row.feeAccount,
                feeAmount: row.feeAmount,
                feeCategoryId,
                feeDescription: row.feeDescription,
                feeName: row.feeName,
                includeQuantity: row.includeQuantity,
                orderNumber: importedRows.indexOf(row),
                quantityUnit: row.quantityUnit,
                taxPercentage: row.taxPercentage
            }, user, database);
        }
        database.exec('COMMIT');
    }
    catch (error) {
        database.exec('ROLLBACK');
        throw error;
    }
}
