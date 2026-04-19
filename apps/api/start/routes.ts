/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import router from '@adonisjs/core/services/router'

const BillsController = () => import('#controllers/bills_controller')

router.get('/', async () => 'It works!')
router.get('/health', async () => ({ status: 'ok' }))

router
  .group(() => {
    router.post('bills', [BillsController, 'store'])
    router.get('bills', [BillsController, 'index'])
    router.get('bills/:id', [BillsController, 'show'])
    router.patch('bills/:id', [BillsController, 'update'])
    router.get('bills/:id/raw', [BillsController, 'downloadRaw'])
  })
  .prefix('/api/v1')
