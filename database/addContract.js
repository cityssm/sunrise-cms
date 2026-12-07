import { debuglog } from 'node:util';
import { dateStringToInteger, dateToInteger, dateToTimeInteger, timeStringToInteger } from '@cityssm/utils-datetime';
import { DEBUG_NAMESPACE } from '../debug.config.js';
import { isAuditLoggingEnabled } from '../helpers/config.helpers.js';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
import { startMsGraphCalendarTask } from '../integrations/msGraphCalendar/taskStart.helpers.js';
import addContractInterment from './addContractInterment.js';
import addFuneralHome from './addFuneralHome.js';
import addOrUpdateContractField from './addOrUpdateContractField.js';
import createAuditLogEntries from './createAuditLogEntries.js';
import { getAuditableContractRecord } from './getAuditableRecords.js';
import getNextContractNumber from './getNextContractNumber.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:database:addContract`);
function ensureFuneralHomeExists(form, user, database) {
    let funeralHomeId = form.funeralHomeId ?? '';
    if (funeralHomeId === 'new') {
        funeralHomeId = addFuneralHome({
            funeralHomeName: form.funeralHomeName ?? '',
            funeralHomeAddress1: form.funeralHomeAddress1 ?? '',
            funeralHomeAddress2: form.funeralHomeAddress2 ?? '',
            funeralHomeCity: form.funeralHomeCity ?? '',
            funeralHomePostalCode: form.funeralHomePostalCode?.toUpperCase() ?? '',
            funeralHomeProvince: form.funeralHomeProvince ?? '',
            funeralHomePhoneNumber: form.funeralHomePhoneNumber ?? ''
        }, user, database);
    }
    return funeralHomeId === '' ? undefined : Number(funeralHomeId);
}
export default function addContract(form, user, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const funeralHomeId = ensureFuneralHomeExists(form, user, database);
    const rightNowMillis = Date.now();
    let { contractNumber } = form;
    if ((contractNumber ?? '') === '') {
        contractNumber = getNextContractNumber(database);
    }
    const contractStartDate = dateStringToInteger(form.contractStartDateString);
    try {
        const result = database
            .prepare(`
        INSERT INTO
          Contracts (
            contractNumber,
            contractTypeId,
            burialSiteId,
            contractStartDate,
            contractEndDate,
            purchaserName,
            purchaserAddress1,
            purchaserAddress2,
            purchaserCity,
            purchaserProvince,
            purchaserCountry,
            purchaserPostalCode,
            purchaserPhoneNumber,
            purchaserEmail,
            purchaserRelationship,
            funeralHomeId,
            funeralDirectorName,
            funeralDate,
            funeralTime,
            directionOfArrival,
            committalTypeId,
            recordCreate_username,
            recordCreate_timeMillis,
            recordUpdate_username,
            recordUpdate_timeMillis
          )
        VALUES
          (
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?
          )
      `)
            .run(contractNumber ?? '', form.contractTypeId, form.burialSiteId === '' ? null : form.burialSiteId, contractStartDate, form.contractEndDateString === undefined ||
            form.contractEndDateString === ''
            ? null
            : dateStringToInteger(form.contractEndDateString), form.purchaserName, form.purchaserAddress1, form.purchaserAddress2, form.purchaserCity, form.purchaserProvince, form.purchaserCountry ?? '', form.purchaserPostalCode.toUpperCase(), form.purchaserPhoneNumber, form.purchaserEmail, form.purchaserRelationship, funeralHomeId ?? null, form.funeralDirectorName, form.funeralDateString === undefined || form.funeralDateString === ''
            ? null
            : dateStringToInteger(form.funeralDateString), form.funeralTimeString === undefined || form.funeralTimeString === ''
            ? null
            : timeStringToInteger(form.funeralTimeString), form.directionOfArrival ?? '', form.committalTypeId === undefined || form.committalTypeId === ''
            ? null
            : form.committalTypeId, user.username, rightNowMillis, user.username, rightNowMillis);
        const contractId = result.lastInsertRowid;
        const contractTypeFieldIds = (form.contractTypeFieldIds ?? '').split(',');
        for (const contractTypeFieldId of contractTypeFieldIds) {
            const fieldValue = form[`fieldValue_${contractTypeFieldId}`];
            if ((fieldValue ?? '') !== '') {
                addOrUpdateContractField({
                    contractId,
                    contractTypeFieldId,
                    fieldValue: fieldValue ?? ''
                }, user, database);
            }
        }
        if ((form.deceasedName ?? '') !== '') {
            addContractInterment({ ...form, contractId }, user, database);
        }
        if ((form.comment ?? '').trim() !== '') {
            const commentDate = dateToInteger(new Date());
            const commentTime = dateToTimeInteger(new Date());
            database
                .prepare(`
          INSERT INTO
            ContractComments (
              contractId,
              commentDate,
              commentTime,
              comment,
              recordCreate_username,
              recordCreate_timeMillis,
              recordUpdate_username,
              recordUpdate_timeMillis
            )
          VALUES
            (?, ?, ?, ?, ?, ?, ?, ?)
        `)
                .run(contractId, commentDate, commentTime ?? 0, form.comment?.trim() ?? '', user.username, rightNowMillis, user.username, rightNowMillis);
        }
        let selectedServiceTypeIds;
        if (Array.isArray(form.serviceTypeId)) {
            selectedServiceTypeIds = form.serviceTypeId;
        }
        else if (form.serviceTypeId === undefined || form.serviceTypeId === '') {
            selectedServiceTypeIds = [];
        }
        else {
            selectedServiceTypeIds = [form.serviceTypeId];
        }
        for (const serviceTypeId of selectedServiceTypeIds) {
            if (serviceTypeId === undefined || serviceTypeId === '') {
                continue;
            }
            database
                .prepare(`
          INSERT INTO
            ContractServiceTypes (
              contractId,
              serviceTypeId,
              contractServiceDetails,
              recordCreate_username,
              recordCreate_timeMillis,
              recordUpdate_username,
              recordUpdate_timeMillis
            )
          VALUES
            (?, ?, '', ?, ?, ?, ?)
        `)
                .run(contractId, Number(serviceTypeId), user.username, rightNowMillis, user.username, rightNowMillis);
        }
        if (isAuditLoggingEnabled) {
            const recordAfter = getAuditableContractRecord(contractId, database);
            createAuditLogEntries({
                mainRecordId: contractId,
                mainRecordType: 'contract',
                updateTable: 'Contracts'
            }, [
                {
                    property: '*',
                    type: 'created',
                    from: undefined,
                    to: recordAfter
                }
            ], user, database);
        }
        if (form.funeralDateString !== undefined && form.funeralDateString !== '') {
            startMsGraphCalendarTask();
        }
        return contractId;
    }
    catch (error) {
        debug('Error adding contract:', error);
        debug('Add Form:', form);
        throw error;
    }
    finally {
        if (connectedDatabase === undefined) {
            database.close();
        }
    }
}
