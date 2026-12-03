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
                        workOrderId: 1,
                        workOrderCloseDate: null,
                        workOrderMilestones: [
                            {
                                workOrderMilestoneId: 11,
                                workOrderMilestoneDate: 20260310,
                                workOrderMilestoneDateString: '2026-03-10',
                                workOrderMilestoneDescription: 'Completed milestone',
                                workOrderMilestoneCompletionDate: 20260310,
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
                        workOrderId: 2,
                        workOrderCloseDate: null,
                        workOrderMilestones: [
                            {
                                workOrderMilestoneId: 22,
                                workOrderMilestoneDate: 20260311,
                                workOrderMilestoneDateString: '2026-03-11',
                                workOrderMilestoneDescription: 'Upcoming milestone',
                                workOrderMilestoneCompletionDate: null,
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
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Start task',
                            workOrderMilestoneCompletionDate: null,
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
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Completed long ago',
                            workOrderMilestoneCompletionDate: 20260310,
                            recordUpdate_timeMillis: now.getTime() - 2 * 60 * 60 * 1000
                        },
                        {
                            workOrderMilestoneId: 92,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Still pending',
                            workOrderMilestoneCompletionDate: null,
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
                    workOrderId: 12,
                    workOrderNumber: 'WO-12',
                    workOrderStatus: 'Open',
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 121,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Pending task',
                            workOrderMilestoneCompletionDate: null,
                            recordUpdate_timeMillis: now.getTime() - 2 * 60 * 1000
                        }
                    ],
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
                    ]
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
                    workOrderId: 20,
                    workOrderCloseDate: 20260310,
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 201,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Done',
                            workOrderMilestoneCompletionDate: 20260310,
                            recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                        }
                    ]
                },
                {
                    workOrderId: 21,
                    workOrderCloseDate: null,
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 211,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Pending',
                            workOrderMilestoneCompletionDate: null,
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
                    workOrderId: 31,
                    workOrderNumber: 'WO-31',
                    workOrderCloseDate: null,
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 311,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Pending',
                            workOrderMilestoneCompletionDate: null,
                            recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                        }
                    ],
                    workOrderContracts: [
                        {
                            contractId: 1,
                            contractNumber: '1',
                            funeralDateString: '2026-03-11',
                            funeralTime: 1300
                        }
                    ]
                },
                {
                    workOrderId: 32,
                    workOrderNumber: 'WO-32',
                    workOrderCloseDate: null,
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 321,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Pending',
                            workOrderMilestoneCompletionDate: null,
                            recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                        }
                    ],
                    workOrderContracts: [
                        {
                            contractId: 2,
                            contractNumber: '2',
                            funeralDateString: '2026-03-11',
                            funeralTime: 900
                        }
                    ]
                },
                {
                    workOrderId: 33,
                    workOrderNumber: 'WO-33',
                    workOrderCloseDate: 20260310,
                    workOrderMilestones: [
                        {
                            workOrderMilestoneId: 331,
                            workOrderMilestoneDate: 20260310,
                            workOrderMilestoneDateString: '2026-03-10',
                            workOrderMilestoneDescription: 'Done',
                            workOrderMilestoneCompletionDate: 20260310,
                            recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                        }
                    ],
                    workOrderContracts: [
                        { contractId: 3, contractNumber: '3', funeralDateString: '2026-03-01' }
                    ]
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
            getWorkOrdersByDate: async (workdayDateString) => {
                if (workdayDateString !== '2026-03-10') {
                    return [];
                }
                return [
                    {
                        workOrderId: 40,
                        workOrderCloseDate: null,
                        workOrderMilestones: [
                            {
                                workOrderMilestoneId: 401,
                                workOrderMilestoneDate: 20260309,
                                workOrderMilestoneDateString: '2026-03-09',
                                workOrderMilestoneDescription: 'Past incomplete',
                                workOrderMilestoneCompletionDate: null,
                                recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                            },
                            {
                                workOrderMilestoneId: 402,
                                workOrderMilestoneDate: 20260308,
                                workOrderMilestoneDateString: '2026-03-08',
                                workOrderMilestoneDescription: 'Past complete',
                                workOrderMilestoneCompletionDate: 20260308,
                                recordUpdate_timeMillis: now.getTime() - 10 * 60 * 1000
                            },
                            {
                                workOrderMilestoneId: 403,
                                workOrderMilestoneDate: 20260310,
                                workOrderMilestoneDateString: '2026-03-10',
                                workOrderMilestoneDescription: 'Today incomplete',
                                workOrderMilestoneCompletionDate: null,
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
