import { Router } from 'express';
import {
  createComment,
  deleteComment,
  deleteDiscussion,
  getDiscussion,
  listComments
} from '../controllers/discussionController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

router.get('/:discussionId', asyncHandler(getDiscussion));
router.get('/:discussionId/comments', asyncHandler(listComments));
router.post('/:discussionId/comments', asyncHandler(createComment));
router.delete('/comments/:commentId', asyncHandler(deleteComment));
router.delete('/:discussionId', asyncHandler(deleteDiscussion));

export default router;
