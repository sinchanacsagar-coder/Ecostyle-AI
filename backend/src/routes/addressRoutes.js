import { Router } from 'express';
import {
  addressSchema,
  createAddress,
  deleteAddress,
  listAddresses,
  setDefaultAddress,
  updateAddress
} from '../controllers/addressController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(requireAuth);
router.get('/', listAddresses);
router.post('/', validate(addressSchema), createAddress);
router.put('/:id', validate(addressSchema), updateAddress);
router.patch('/:id/default', setDefaultAddress);
router.delete('/:id', deleteAddress);

export default router;
