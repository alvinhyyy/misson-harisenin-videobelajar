import { Router } from 'express'
import * as authController from '../controllers/authController.js'
import * as authMiddleware from '../middlewares/authMiddleware.js'

const router = Router()

router.post('/register', authController.register)
router.post('/login', authController.login)
router.get('/verify-email', authController.verifyEmail)
router.get('/me', authMiddleware.verifyToken, authController.me)

export default router
