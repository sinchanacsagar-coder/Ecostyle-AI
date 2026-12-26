import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  cancelMyOrder,
  checkout,
  checkoutSchema,
  getOrderByNumber,
  listMyOrders
} from '../controllers/orderController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const checkoutLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false
});

router.use(requireAuth);
router.post('/checkout', checkoutLimiter, validate(checkoutSchema), checkout);
router.get('/', listMyOrders);
router.get('/:orderNumber', getOrderByNumber);
router.patch('/:orderNumber/cancel', cancelMyOrder);

export default router;
