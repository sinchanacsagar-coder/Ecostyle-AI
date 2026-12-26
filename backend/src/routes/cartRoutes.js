import { Router } from 'express';
import {
  addCartItem,
  addCartItemSchema,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
  updateCartItemSchema
} from '../controllers/cartController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);
router.get('/', getCart);
router.post('/items', validate(addCartItemSchema), addCartItem);
router.put('/items/:itemId', validate(updateCartItemSchema), updateCartItem);
router.delete('/items/:itemId', removeCartItem);
router.delete('/', clearCart);

export default router;
