import assert from 'node:assert'
import { after, describe, it } from 'node:test'

import addBurialSite from '../database/addBurialSite.js'
import addBurialSiteAttachment from '../database/addBurialSiteAttachment.js'
import addCemetery from '../database/addCemetery.js'
import { deleteRecord } from '../database/deleteRecord.js'
import getBurialSite from '../database/getBurialSite.js'
import getBurialSiteAttachment from '../database/getBurialSiteAttachment.js'
import getBurialSiteAttachments from '../database/getBurialSiteAttachments.js'
import updateBurialSiteAttachment from '../database/updateBurialSiteAttachment.js'
import { getDatabaseConnection } from '../helpers/database.helpers.js'

const testUser: User = {
  username: 'testUser',
  userProperties: {
    canUpdateCemeteries: true,
    canUpdateContracts: true,
    canUpdateTransactions: true,
    canUpdateWorkOrders: true,
    isAdmin: false
  },
  userSettings: {}
}

// eslint-disable-next-line node-test/no-async-describe
await describe('database/burialSiteAttachments', async () => {
  const database = getDatabaseConnection()

  after(() => {
    database.close()
  })

  await it('can execute getBurialSiteAttachment()', () => {
    try {
      getBurialSiteAttachment(1, database)
    } catch (error) {
      assert.fail(`getBurialSiteAttachment() threw an error: ${error}`)
    }
  })

  await it('can execute getBurialSiteAttachments()', () => {
    try {
      getBurialSiteAttachments(1, database)
    } catch (error) {
      assert.fail(`getBurialSiteAttachments() threw an error: ${error}`)
    }
  })

  await it('can add and update burial site attachments with one thumbnail', async () => {
    const testSuffix = Date.now().toString()

    const cemeteryId = addCemetery(
      {
        cemeteryName: `Attachment Test Cemetery ${testSuffix}`,
        cemeteryKey: `ATT${testSuffix.slice(-5)}`,
        cemeteryDescription: '',
        parentCemeteryId: '',

        cemeteryLatitude: '',
        cemeteryLongitude: '',
        cemeterySvg: '',

        cemeteryAddress1: '',
        cemeteryAddress2: '',
        cemeteryCity: '',
        cemeteryPostalCode: '',
        cemeteryProvince: '',

        cemeteryPhoneNumber: '',

        findagraveCemeteryId: ''
      },
      testUser,
      database
    )

    const burialSiteKeys = addBurialSite(
      {
        cemeteryId,

        burialSiteNameSegment1: 'ATT',
        burialSiteNameSegment2: testSuffix.slice(-5),

        burialSiteStatusId: 1,
        burialSiteTypeId: 1,

        cemeterySvgId: '',
        burialSiteLatitude: '',
        burialSiteLongitude: ''
      },
      testUser,
      database
    )

    const thumbnailAttachmentId = addBurialSiteAttachment(
      {
        burialSiteId: burialSiteKeys.burialSiteId,
        attachmentTitle: 'Attachment A',
        attachmentDetails: 'Attachment A details',
        fileName: 'a.jpg',
        filePath: '/tmp',
        isThumbnail: true
      },
      testUser,
      database
    )

    const secondAttachmentId = addBurialSiteAttachment(
      {
        burialSiteId: burialSiteKeys.burialSiteId,
        attachmentTitle: 'Attachment B',
        attachmentDetails: 'Attachment B details',
        fileName: 'b.jpg',
        filePath: '/tmp',
        isThumbnail: true
      },
      testUser,
      database
    )

    let attachments = getBurialSiteAttachments(
      burialSiteKeys.burialSiteId,
      database
    )

    assert.strictEqual(attachments.length, 2)
    assert.strictEqual(
      attachments.filter((attachment) => Boolean(attachment.isThumbnail))
        .length,
      1,
      'Expected exactly one thumbnail attachment after add'
    )
    assert.strictEqual(
      attachments[0].burialSiteAttachmentId,
      secondAttachmentId,
      'Expected newest thumbnail to be first in the list'
    )

    const isUpdated = updateBurialSiteAttachment(
      thumbnailAttachmentId,
      {
        attachmentTitle: 'Attachment A Updated',
        attachmentDetails: 'Updated details',
        isThumbnail: true
      },
      testUser,
      database
    )

    assert.ok(isUpdated)

    attachments = getBurialSiteAttachments(
      burialSiteKeys.burialSiteId,
      database
    )

    assert.strictEqual(
      attachments.filter((attachment) => Boolean(attachment.isThumbnail))
        .length,
      1,
      'Expected exactly one thumbnail attachment after update'
    )
    assert.strictEqual(
      attachments[0].burialSiteAttachmentId,
      thumbnailAttachmentId,
      'Expected updated thumbnail attachment to be first in the list'
    )

    const burialSite = await getBurialSite(
      burialSiteKeys.burialSiteId,
      false,
      database
    )

    assert.notStrictEqual(burialSite, undefined)
    assert.strictEqual(burialSite?.burialSiteAttachments?.length, 2)

    const deleteSecondAttachment = deleteRecord(
      'BurialSiteAttachments',
      secondAttachmentId,
      testUser,
      database
    )

    const deleteFirstAttachment = deleteRecord(
      'BurialSiteAttachments',
      thumbnailAttachmentId,
      testUser,
      database
    )

    assert.ok(deleteSecondAttachment)
    assert.ok(deleteFirstAttachment)
  })
})
