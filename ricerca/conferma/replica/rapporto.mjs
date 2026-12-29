import * as settings from './base.mjs'
import { openings, sealed } from './aperture.mjs'
import { analyze } from './statistiche.mjs'
import { recalculate } from '../rapporto.mjs'

recalculate({ settings, openings, sealed, analyze,
  seal: '55b182a096427d404e6caac25d06c4679be7a2d4', label: 'Replica' })
