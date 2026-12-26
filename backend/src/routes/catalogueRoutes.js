import { Router } from 'express';
import {
  getAlternatives,
  getProductDetail,
  listCategories,
  listFeaturedReviews,
  listProducts,
  reviewSchema,
  upsertReview
} from '../controllers/productController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/categories', listCategories);
router.get('/reviews/featured', listFeaturedReviews);
router.get('/products', listProducts);
router.get('/products/:id/alternatives', getAlternatives);
router.post('/products/:id/reviews', requireAuth, validate(reviewSchema), upsertReview);
router.get('/products/:slug', getProductDetail);

export default router;
