import { isAuditLoggingEnabled } from '../helpers/config.helpers.js';
import { getDatabaseConnection } from '../helpers/database.helpers.js';
import { datePartsToInteger } from '../helpers/partialDate.helpers.js';
import { startMsGraphCalendarTask } from '../integrations/msGraphCalendar/taskStart.helpers.js';
import createAuditLogEntries from './createAuditLogEntries.js';
export default function addContractInterment(contractForm, user, connectedDatabase) {
    const database = connectedDatabase ?? getDatabaseConnection();
    const result = database
        .prepare(`
      SELECT
        MAX(intermentNumber) AS maxIntermentNumber
      FROM
        ContractInterments
      WHERE
        contractId = ?
    `)
        .get(contractForm.contractId);
    const newIntermentNumber = (result?.maxIntermentNumber ?? 0) + 1;
    const rightNowMillis = Date.now();
    database
        .prepare(`
      INSERT INTO
        ContractInterments (
          contractId,
          intermentNumber,
          deceasedName,
          deceasedAddress1,
          deceasedAddress2,
          deceasedCity,
          deceasedProvince,
          deceasedCountry,
          deceasedPostalCode,
          birthDate,
          birthPlace,
          deathDate,
          deathPlace,
          deathAge,
          deathAgePeriod,
          intermentContainerTypeId,
          intermentDepthId,
          findagraveMemorialId,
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
          ?
        )
    `)
        .run(contractForm.contractId, newIntermentNumber, contractForm.deceasedName ?? '', contractForm.deceasedAddress1 ?? '', contractForm.deceasedAddress2 ?? '', contractForm.deceasedCity ?? '', contractForm.deceasedProvince ?? '', contractForm.deceasedCountry ?? '', contractForm.deceasedPostalCode?.toUpperCase() ?? '', datePartsToInteger(contractForm.birthYear ?? '', contractForm.birthMonth ?? '', contractForm.birthDay ?? '') ?? null, contractForm.birthPlace ?? '', datePartsToInteger(contractForm.deathYear ?? '', contractForm.deathMonth ?? '', contractForm.deathDay ?? '') ?? null, contractForm.deathPlace ?? '', contractForm.deathAge === undefined || contractForm.deathAge === ''
        ? null
        : contractForm.deathAge, contractForm.deathAgePeriod ?? '', contractForm.intermentContainerTypeId === undefined ||
        contractForm.intermentContainerTypeId === ''
        ? null
        : contractForm.intermentContainerTypeId, contractForm.intermentDepthId === undefined ||
        contractForm.intermentDepthId === ''
        ? null
        : contractForm.intermentDepthId, contractForm.findagraveMemorialId === undefined ||
        contractForm.findagraveMemorialId === ''
        ? null
        : (contractForm.findagraveMemorialId ?? ''), user.username, rightNowMillis, user.username, rightNowMillis);
    if (isAuditLoggingEnabled) {
        const recordAfter = database
            .prepare(`
        SELECT
          *
        FROM
          ContractInterments
        WHERE
          contractId = ?
          AND intermentNumber = ?
      `)
            .get(contractForm.contractId, newIntermentNumber);
        createAuditLogEntries({
            mainRecordId: contractForm.contractId,
            mainRecordType: 'contract',
            recordIndex: newIntermentNumber,
            updateTable: 'ContractInterments'
        }, [
            {
                property: '*',
                type: 'created',
                from: undefined,
                to: recordAfter
            }
        ], user, database);
    }
    if (connectedDatabase === undefined) {
        database.close();
    }
    startMsGraphCalendarTask();
    return newIntermentNumber;
}
