import type { Request, Response } from 'express'

import { getCachedSettingValue } from '../../helpers/cache/settings.cache.js'
import { i18next } from '../../helpers/i18n.helpers.js'
import type { FuneralHome } from '../../types/record.types.js'

export default function handler(_request: Request, response: Response): void {
  const funeralHome: FuneralHome = {
    funeralHomeName: '',

    funeralHomeAddress1: '',
    funeralHomeAddress2: '',
    funeralHomeCity: getCachedSettingValue('defaults.city'),
    funeralHomePostalCode: '',
    funeralHomeProvince: getCachedSettingValue('defaults.province'),

    funeralHomePhoneNumber: '',

    isAvailableOnPortal: false
  }

  response.render('funeral-homes/edit', {
    headTitle: i18next.t('contracts.createNewFuneralHome', {
      lng: response.locals.lng
    }),

    funeralHome,
    isCreate: true
  })
}
