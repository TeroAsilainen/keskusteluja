import { Router } from 'express';
import {
  createGroup,
  decideJoinRequest,
  getGroup,
  listGroups,
  listJoinRequests,
  listMyGroups,
  requestJoin
} from '../controllers/groupController.js';
import { createDiscussion, listDiscussions } from '../controllers/discussionController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = Router();

router.get('/', asyncHandler(listGroups));
router.post('/', asyncHandler(createGroup));
router.get('/mine', asyncHandler(listMyGroups));
router.get('/:groupId', asyncHandler(getGroup));
router.post('/:groupId/requests', asyncHandler(requestJoin));
router.get('/:groupId/requests', asyncHandler(listJoinRequests));
router.patch('/:groupId/requests/:requestId', asyncHandler(decideJoinRequest));
router.get('/:groupId/discussions', asyncHandler(listDiscussions));
router.post('/:groupId/discussions', asyncHandler(createDiscussion));

export default router;
