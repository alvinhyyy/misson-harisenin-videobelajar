import { Router } from 'express'
import * as uploadController from '../controllers/uploadController.js'
import * as authMiddleware from '../middlewares/authMiddleware.js'
import { uploadImage } from '../services/uploadService.js'

const router = Router()

router.post('/', authMiddleware.verifyToken, uploadImage, uploadController.upload)

export default router
