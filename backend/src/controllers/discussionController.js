import {
  createComment as saveComment,
  createDiscussion as saveDiscussion,
  findDiscussion,
  listDiscussionComments,
  listGroupDiscussions,
  removeComment,
  removeDiscussion
} from '../data/discussionData.js';
import { isGroupMember } from '../data/groupData.js';
import { sendValidationError, text, validId } from '../middleware/validation.js';

export async function listDiscussions(req, res, next) {
  const { groupId } = req.params;
  if (!validId(groupId)) return res.status(400).json({ error: 'Virheellinen ryhmätunniste.' });
  try {
    if (!(await isGroupMember(groupId, req.user.id))) {
      return res.status(403).json({ error: 'Vain ryhmän jäsenet näkevät keskustelut.' });
    }
    res.json({ discussions: await listGroupDiscussions(groupId) });
  } catch (error) { next(error); }
}

export async function createDiscussion(req, res, next) {
  const { groupId } = req.params;
  if (!validId(groupId)) return res.status(400).json({ error: 'Virheellinen ryhmätunniste.' });
  const { title, body } = req.body ?? {};
  const validationError = text(title, { min: 3, max: 160, field: 'Otsikko' })
    || text(body, { min: 1, max: 10000, field: 'Viesti' });
  if (sendValidationError(res, validationError)) return;
  try {
    if (!(await isGroupMember(groupId, req.user.id))) {
      return res.status(403).json({ error: 'Vain ryhmän jäsenet voivat aloittaa keskusteluja.' });
    }
    const discussion = await saveDiscussion(groupId, title.trim(), body.trim(), req.user.id);
    res.status(201).json({ discussion });
  } catch (error) { next(error); }
}

export async function deleteDiscussion(req, res, next) {
  if (!validId(req.params.discussionId)) return res.status(400).json({ error: 'Virheellinen keskustelutunniste.' });
  try {
    if (!(await removeDiscussion(req.params.discussionId, req.user.id))) {
      return res.status(404).json({ error: 'Keskustelua ei löytynyt tai sinulla ei ole oikeutta poistaa sitä.' });
    }
    res.status(204).end();
  } catch (error) { next(error); }
}

export async function getDiscussion(req, res, next) {
  const { discussionId } = req.params;
  if (!validId(discussionId)) return res.status(400).json({ error: 'Virheellinen keskustelutunniste.' });
  try {
    const discussion = await findDiscussion(discussionId);
    if (!discussion) return res.status(404).json({ error: 'Keskustelua ei löytynyt.' });
    if (!(await isGroupMember(discussion.group_id, req.user.id))) {
      return res.status(403).json({ error: 'Vain ryhmän jäsenet näkevät keskustelun.' });
    }
    res.json({ discussion });
  } catch (error) { next(error); }
}

export async function listComments(req, res, next) {
  const { discussionId } = req.params;
  if (!validId(discussionId)) return res.status(400).json({ error: 'Virheellinen keskustelutunniste.' });
  try {
    const discussion = await findDiscussion(discussionId);
    if (!discussion) return res.status(404).json({ error: 'Keskustelua ei löytynyt.' });
    if (!(await isGroupMember(discussion.group_id, req.user.id))) {
      return res.status(403).json({ error: 'Vain ryhmän jäsenet näkevät kommentit.' });
    }
    res.json({ comments: await listDiscussionComments(discussionId) });
  } catch (error) { next(error); }
}

export async function createComment(req, res, next) {
  const { discussionId } = req.params;
  if (!validId(discussionId)) return res.status(400).json({ error: 'Virheellinen keskustelutunniste.' });
  const validationError = text(req.body?.body, { min: 1, max: 5000, field: 'Kommentti' });
  if (sendValidationError(res, validationError)) return;
  try {
    const discussion = await findDiscussion(discussionId);
    if (!discussion) return res.status(404).json({ error: 'Keskustelua ei löytynyt.' });
    if (!(await isGroupMember(discussion.group_id, req.user.id))) {
      return res.status(403).json({ error: 'Vain ryhmän jäsenet voivat kommentoida.' });
    }
    const comment = await saveComment(discussionId, req.user.id, req.body.body.trim());
    res.status(201).json({ comment });
  } catch (error) { next(error); }
}

export async function deleteComment(req, res, next) {
  const { commentId } = req.params;
  if (!validId(commentId)) return res.status(400).json({ error: 'Virheellinen kommenttitunniste.' });
  try {
    if (!(await removeComment(commentId, req.user.id))) {
      return res.status(404).json({ error: 'Kommenttia ei löytynyt tai sinulla ei ole oikeutta poistaa sitä.' });
    }
    res.status(204).end();
  } catch (error) { next(error); }
}
