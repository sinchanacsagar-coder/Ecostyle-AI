import { Router } from 'express';
import {
  adminCreateCategory,
  adminCreateProduct,
  adminDeleteCategory,
  adminDeleteProduct,
  adminListCustomers,
  adminListOrders,
  adminListProducts,
  adminProductSchema,
  adminUpdateCategory,
  adminUpdateOrderStatus,
  adminUpdateProduct,
  adminUploadProductImage,
  categorySchema,
  exportCsv,
  getAnalytics,
  orderStatusSchema
} from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { memoryImageUpload, verifyUploadedImageBuffer } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/analytics', getAnalytics);
router.get('/analytics/export', exportCsv);

router.get('/products', adminListProducts);
router.post('/products', validate(adminProductSchema), adminCreateProduct);
router.put('/products/:id', validate(adminProductSchema), adminUpdateProduct);
router.delete('/products/:id', adminDeleteProduct);

router.post(
  '/upload',
  memoryImageUpload.single('image'),
  verifyUploadedImageBuffer,
  adminUploadProductImage
);

router.post('/categories', validate(categorySchema), adminCreateCategory);
router.put('/categories/:id', validate(categorySchema), adminUpdateCategory);
router.delete('/categories/:id', adminDeleteCategory);

router.get('/orders', adminListOrders);
router.patch('/orders/:id/status', validate(orderStatusSchema), adminUpdateOrderStatus);

router.get('/customers', adminListCustomers);

export default router;
