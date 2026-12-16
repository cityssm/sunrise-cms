import addFee from '../../database/addFee.js';
import addFeeCategory from '../../database/addFeeCategory.js';
import { getDatabaseConnection } from '../../helpers/database.helpers.js';
let feeCategoryId = 0;
const feeCache = new Map();
export function getFeeIdByFeeDescription(feeDescription, user) {
    if (feeCache.keys.length === 0) {
        const database = getDatabaseConnection(true);
        const records = database
            .prepare(`select feeId, feeCategoryId, feeDescription
          from Fees
          where feeDescription like 'CMPP_FEE_%'`)
            .all();
        for (const record of records) {
            if (feeCategoryId === 0) {
                feeCategoryId = record.feeCategoryId;
            }
            feeCache.set(record.feeDescription, record.feeId);
        }
        database.close();
    }
    let feeId = feeCache.get(feeDescription);
    if (feeId === undefined) {
        if (feeCategoryId === 0) {
            feeCategoryId = addFeeCategory({
                feeCategory: 'Legacy Fees'
            }, user);
        }
        feeId = addFee({
            feeName: feeDescription.slice(9),
            feeAccount: '',
            feeCategoryId,
            feeDescription,
            burialSiteTypeId: '',
            contractTypeId: ''
        }, user);
        feeCache.set(feeDescription, feeId);
    }
    return feeId;
}
