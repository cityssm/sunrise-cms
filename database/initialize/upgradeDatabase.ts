/* eslint-disable @typescript-eslint/no-magic-numbers */

import type { DatabaseSync } from 'node:sqlite'

import { getCurrentUserVersion } from './helpers.js'

export default async function upgradeDatabase(
  database: DatabaseSync
): Promise<number> {
  let currentVersion = getCurrentUserVersion(database)

  if (currentVersion < 1) {
    const upgradeToVersion1 = await import('./upgradeToVersion1.js')
    currentVersion = upgradeToVersion1.default(database)
  }

  if (currentVersion < 2) {
    const upgradeToVersion2 = await import('./upgradeToVersion2.js')
    currentVersion = upgradeToVersion2.default(database)
  }

  if (currentVersion < 3) {
    const upgradeToVersion3 = await import('./upgradeToVersion3.js')
    currentVersion = upgradeToVersion3.default(database)
  }

  if (currentVersion < 4) {
    const upgradeToVersion4 = await import('./upgradeToVersion4.js')
    currentVersion = upgradeToVersion4.default(database)
  }

  if (currentVersion < 5) {
    const upgradeToVersion5 = await import('./upgradeToVersion5.js')
    currentVersion = upgradeToVersion5.default(database)
  }

  if (currentVersion < 6) {
    const upgradeToVersion6 = await import('./upgradeToVersion6.js')
    currentVersion = upgradeToVersion6.default(database)
  }

  if (currentVersion < 7) {
    const upgradeToVersion7 = await import('./upgradeToVersion7.js')
    currentVersion = upgradeToVersion7.default(database)
  }

  if (currentVersion < 8) {
    const upgradeToVersion8 = await import('./upgradeToVersion8.js')
    currentVersion = upgradeToVersion8.default(database)
  }

  if (currentVersion < 9) {
    const upgradeToVersion9 = await import('./upgradeToVersion9.js')
    currentVersion = upgradeToVersion9.default(database)
  }

  return currentVersion
}
