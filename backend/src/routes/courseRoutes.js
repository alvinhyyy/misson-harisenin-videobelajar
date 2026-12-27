import { Router } from 'express'
import * as courseController from '../controllers/courseController.js'

const router = Router()

router.get('/', courseController.list)
router.get('/:id', courseController.detail)
router.post('/', courseController.create)
router.patch('/:id', courseController.update({ partial: true }))
router.put('/:id', courseController.update({ partial: false }))
router.delete('/:id', courseController.remove)

export default router
