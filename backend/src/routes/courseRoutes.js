import { Router } from 'express'
import * as courseController from '../controllers/courseController.js'
import * as authMiddleware from '../middlewares/authMiddleware.js'

const router = Router()

// Every /course endpoint needs a valid JWT from POST /login
router.get('/', authMiddleware.verifyToken, courseController.list)
router.get('/:id', authMiddleware.verifyToken, courseController.detail)
router.post('/', authMiddleware.verifyToken, courseController.create)
router.patch('/:id', authMiddleware.verifyToken, courseController.update({ partial: true }))
router.put('/:id', authMiddleware.verifyToken, courseController.update({ partial: false }))
router.delete('/:id', authMiddleware.verifyToken, courseController.remove)

export default router
