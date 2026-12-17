const recordIdColumns = new Map([
    ['BurialSiteStatuses', 'burialSiteStatusId'],
    ['BurialSiteTypeFields', 'burialSiteTypeFieldId'],
    ['BurialSiteTypes', 'burialSiteTypeId'],
    ['CommittalTypes', 'committalTypeId'],
    ['CommentTypes', 'commentTypeId'],
    ['ContractTypeFields', 'contractTypeFieldId'],
    ['ContractTypes', 'contractTypeId'],
    ['FeeCategories', 'feeCategoryId'],
    ['Fees', 'feeId'],
    ['IntermentContainerTypes', 'intermentContainerTypeId'],
    ['IntermentDepths', 'intermentDepthId'],
    ['PaymentTypes', 'paymentTypeId'],
    ['ServiceTypes', 'serviceTypeId'],
    ['WorkOrderMilestoneTypes', 'workOrderMilestoneTypeId'],
    ['WorkOrderStatuses', 'workOrderStatusId'],
    ['WorkOrderTypes', 'workOrderTypeId']
]);
export default function updateRecordOrderNumber(recordTable, recordId, orderNumber, connectedDatabase) {
    const result = connectedDatabase
        .prepare(`
      UPDATE ${recordTable}
      SET
        orderNumber = ?
      WHERE
        recordDelete_timeMillis IS NULL
        AND ${recordIdColumns.get(recordTable)} = ?
    `)
        .run(orderNumber, recordId);
    return result.changes > 0;
}
