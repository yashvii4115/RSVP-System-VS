const express = require('express');
const router = express.Router();
const {
  getEventRatings,
  createOrUpdateRating,
  deleteRating,
  toggleLike,
  toggleDislike,
  getUserEventRating
} = require('../controllers/ratingController');
const { auth } = require('../middleware/auth');

// Public routes
router.get('/events/:eventId', getEventRatings);

// Protected routes
router.use(auth); // Apply auth middleware to all routes below

router.post('/events/:eventId', createOrUpdateRating);
router.get('/events/:eventId/my', getUserEventRating);
router.delete('/:ratingId', deleteRating);
router.post('/:ratingId/like', toggleLike);
router.delete('/:ratingId/like', toggleLike); // Unlike by sending DELETE to same endpoint
router.post('/:ratingId/dislike', toggleDislike);
router.delete('/:ratingId/dislike', toggleDislike); // Undislike by sending DELETE to same endpoint

module.exports = router;