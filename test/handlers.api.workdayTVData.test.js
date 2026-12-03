import assert from 'node:assert';
import { describe, it } from 'node:test';
import { buildWorkdayTvData } from '../handlers/apiGet/workdayTvData.js';
await describe('handlers.apiGet.workdayTVData', async () => {
    await it('shows tomorrow when today has no remaining activities', async () => {
        const now = new Date('2026-03-10T12:00:00');
        const byDate = new Map([
            [
                '2026-03-10',
                [
                    {
                        workOrderCloseDate: null,
                        workOrderId: 1,
                        workOrderMilestones: [
                            {
                                workOrderMilestoneId: 11,
                                workOrderId: 1,
                                workOrderMilestoneCompletionDate: 20260310,
                                workOrderMilestoneDate: 20260310,
                                workOrderMilestoneDateString: '2026-03-10',
                                workOrderMilestoneDescription: 'Completed milestone',
                                recordUpdate_timeMillis: now.getTime() - 3 * 60 * 60 * 1000
                            }
                        ]
                    }
                ]
            ],
            [
                '2026-03-11',
                [
                    {
                        workOrderCloseDate: null,
                        workOrderId: 2,
                        workOrderMilestones: [
                            {
                                workOrderMilestoneId: 22,
                                workOrderId: 2,
                                workOrderMilestoneCompletionDate: null,
                                workOrderMilestoneDate: 20260311,
                                workOrderMilestoneDateString: '2026-03-11',
                                workOrderMilestoneDescription: 'Upcoming milestone',
                                workOrderMilestoneTime: 1300,
                                workOrderMilestoneTimePeriodString: '1:00 p.m.',
                                workOrderMilestoneTimeString: '13:00',
                                recordUpdate_timeMillis: now.getTime()
                            }
                        ]
                    }
                ]
            ]
        ]);
        const responseData = await buildWorkdayTvData({
            getIncompletePastMilestonesCount: async () => 0,
            getWorkOrdersByDate: async (workdayDateString) => byDate.get(workdayDateString) ?? [],
            now
        });
        assert.strictEqual(responseData.workdayDateString, '2026-03-11');
        assert.strictEqual(responseData.workdayDateLabel, 'Tomorrow');
        assert.strictEqual(responseData.hasTodayWorkdayDate, false);
        assert.strictEqual(responseData.workOrders.length, 1);
    });
    await it('highlights overdue milestones and recently updated work orders', async () => {
        const now = new Date('2026-03-10T11:30:00');
        const responseData = await buildWorkdayTvData({
            getIncompletePastMilestonesCount: async () => 0,
            getWorkOrdersByDate: async () => [
                {
                    recordUpdate_timeMillis: now.getTime() - 15 * 60 * 1000,
                    workOrderId: 5,
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 51,
                            workOrderId: 5,
                            workOrderMilestoneCompletionDate: null,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Start task',
                            workOrderMilestoneTime: 900,
                            workOrderMilestoneTimePeriodString: '9:00 a.m.',
                            workOrderMilestoneTimeString: '09:00',
                            recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                        }
                    ]
                }
            ],
            now
        });
        assert.strictEqual(responseData.workOrders[0].isRecentlyUpdated, true);
        assert.strictEqual(responseData.workOrders[0].workOrderMilestones[0].isOverdue, true);
    });
    await it('drops stale completed milestones from the display', async () => {
        const now = new Date('2026-03-10T16:00:00');
        const responseData = await buildWorkdayTvData({
            getIncompletePastMilestonesCount: async () => 0,
            getWorkOrdersByDate: async () => [
                {
                    workOrderId: 9,
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 91,
                            workOrderId: 9,
                            workOrderMilestoneCompletionDate: 20260310,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Completed long ago',
                            recordUpdate_timeMillis: now.getTime() - 2 * 60 * 60 * 1000
                        },
                        {
                            workOrderMilestoneId: 92,
                            workOrderId: 9,
                            workOrderMilestoneCompletionDate: null,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Still pending',
                            workOrderMilestoneTime: 1700,
                            recordUpdate_timeMillis: now.getTime() - 5 * 60 * 1000
                        }
                    ]
                }
            ],
            now
        });
        assert.strictEqual(responseData.workOrders.length, 1);
        assert.strictEqual(responseData.workOrders[0].workOrderMilestones.length, 1);
        assert.strictEqual(responseData.workOrders[0].workOrderMilestones[0].workOrderMilestoneId, 92);
    });
    await it('includes status and contract details in the response', async () => {
        const now = new Date('2026-03-10T09:00:00');
        const responseData = await buildWorkdayTvData({
            getIncompletePastMilestonesCount: async () => 0,
            getWorkOrdersByDate: async () => [
                {
                    workOrderContracts: [
                        {
                            contractId: 1,
                            contractNumber: 'CN-1',
                            burialSiteName: 'A-1-2',
                            cemeteryName: 'North Cemetery',
                            funeralHomeName: 'Sunrise Funeral Home',
                            funeralDirectorName: 'Director Name',
                            directionOfArrival: 'N',
                            directionOfArrivalDescription: 'North Gate',
                            funeralDateString: '2026-03-10',
                            funeralTimePeriodString: '9:30 a.m.',
                            contractInterments: [{ deceasedName: 'Test Deceased' }]
                        }
                    ],
                    workOrderId: 12,
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 121,
                            workOrderId: 12,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Pending task',
                            workOrderMilestoneCompletionDate: null,
                            recordUpdate_timeMillis: now.getTime() - 2 * 60 * 1000
                        }
                    ],
                    workOrderNumber: 'WO-12',
                    workOrderStatus: 'Open'
                }
            ],
            now
        });
        assert.strictEqual(responseData.workOrders[0].workOrderStatus, 'Open');
        assert.strictEqual(responseData.workOrders[0].contracts.length, 1);
        assert.strictEqual(responseData.workOrders[0].contracts[0].deceasedNames[0], 'Test Deceased');
        assert.strictEqual(responseData.workOrders[0].contracts[0].directionOfArrivalDescription, 'North Gate');
    });
    await it('does not include complete closed work orders', async () => {
        const now = new Date('2026-03-10T09:00:00');
        const responseData = await buildWorkdayTvData({
            getIncompletePastMilestonesCount: async () => 0,
            getWorkOrdersByDate: async () => [
                {
                    workOrderCloseDate: 20260310,
                    workOrderId: 20,
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 201,
                            workOrderId: 20,
                            workOrderMilestoneCompletionDate: 20260310,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Done',
                            recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                        }
                    ]
                },
                {
                    workOrderCloseDate: null,
                    workOrderId: 21,
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 211,
                            workOrderId: 21,
                            workOrderMilestoneCompletionDate: null,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Pending',
                            recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                        }
                    ]
                }
            ],
            now
        });
        const openWorkOrder = responseData.workOrders.find((workOrder) => workOrder.workOrderId === 21);
        assert.strictEqual(responseData.workOrders.some((workOrder) => workOrder.workOrderId === 20), false);
        assert.strictEqual(openWorkOrder?.isCompleteAndClosed, false);
        assert.strictEqual(openWorkOrder?.hasOutstandingMilestones, true);
    });
    await it('orders by service date for visible work orders', async () => {
        const now = new Date('2026-03-10T09:00:00');
        const responseData = await buildWorkdayTvData({
            getIncompletePastMilestonesCount: async () => 0,
            getWorkOrdersByDate: async () => [
                {
                    workOrderCloseDate: null,
                    workOrderContracts: [
                        {
                            contractId: 1,
                            contractNumber: '1',
                            funeralDateString: '2026-03-11',
                            funeralTime: 1300
                        }
                    ],
                    workOrderId: 31,
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 311,
                            workOrderId: 31,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Pending',
                            workOrderMilestoneCompletionDate: null,
                            recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                        }
                    ],
                    workOrderNumber: 'WO-31'
                },
                {
                    workOrderCloseDate: null,
                    workOrderContracts: [
                        {
                            contractId: 2,
                            contractNumber: '2',
                            funeralDateString: '2026-03-11',
                            funeralTime: 900
                        }
                    ],
                    workOrderId: 32,
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 321,
                            workOrderId: 32,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Pending',
                            workOrderMilestoneCompletionDate: null,
                            recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                        }
                    ],
                    workOrderNumber: 'WO-32'
                },
                {
                    workOrderCloseDate: 20260310,
                    workOrderContracts: [
                        {
                            contractId: 3,
                            contractNumber: '3',
                            funeralDateString: '2026-03-01'
                        }
                    ],
                    workOrderId: 33,
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 331,
                            workOrderId: 33,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Done',
                            workOrderMilestoneCompletionDate: 20260310,
                            recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                        }
                    ],
                    workOrderNumber: 'WO-33'
                }
            ],
            now
        });
        assert.deepStrictEqual(responseData.workOrders.map((workOrder) => workOrder.workOrderId), [32, 31]);
    });
    await it('counts incomplete milestones from previous days', async () => {
        const now = new Date('2026-03-10T09:00:00');
        const responseData = await buildWorkdayTvData({
            getIncompletePastMilestonesCount: async () => 1,
            async getWorkOrdersByDate(workdayDateString) {
                if (workdayDateString !== '2026-03-10') {
                    return [];
                }
                return [
                    {
                        workOrderCloseDate: null,
                        workOrderId: 40,
                        workOrderMilestones: [
                            {
                                workOrderMilestoneId: 401,
                                workOrderId: 40,
                                workOrderMilestoneCompletionDate: null,
                                workOrderMilestoneDate: 20260309,
                                workOrderMilestoneDateString: '2026-03-09',
                                workOrderMilestoneDescription: 'Past incomplete',
                                recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                            },
                            {
                                workOrderMilestoneId: 402,
                                workOrderId: 40,
                                workOrderMilestoneCompletionDate: 20260308,
                                workOrderMilestoneDate: 20260308,
                                workOrderMilestoneDateString: '2026-03-08',
                                workOrderMilestoneDescription: 'Past complete',
                                recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                            },
                            {
                                workOrderMilestoneId: 403,
                                workOrderId: 40,
                                workOrderMilestoneCompletionDate: null,
                                workOrderMilestoneDate: 20260310,
                                workOrderMilestoneDateString: '2026-03-10',
                                workOrderMilestoneDescription: 'Today incomplete',
                                recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                            }
                        ]
                    }
                ];
            },
            now
        });
        assert.strictEqual(responseData.hasTodayWorkdayDate, true);
        assert.strictEqual(responseData.incompletePastMilestonesCount, 1);
    });
});
