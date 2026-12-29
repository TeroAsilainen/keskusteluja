import {
  createGroup as saveGroup,
  createJoinRequest,
  decideJoinRequest as updateJoinRequest,
  findGroup,
  findGroupFounder,
  isGroupMember,
  listGroupJoinRequests,
  listGroups as getGroups,
  listMyGroups as getMyGroups
} from '../data/groupData.js';
import { sendValidationError, text, validId } from '../middleware/validation.js';

export async function listGroups(req, res, next) {
  try {
    res.json({ groups: await getGroups(req.user.id) });
  } catch (error) { next(error); }
}

export async function createGroup(req, res, next) {
  const { name, description = '' } = req.body ?? {};
  const validationError = text(name, { min: 2, max: 80, field: 'Ryhmän nimi' })
    || text(description, { min: 0, max: 500, field: 'Kuvaus' });
  if (sendValidationError(res, validationError)) return;

  try {
    const group = await saveGroup(name.trim(), description.trim(), req.user.id);
    res.status(201).json({ group });
  } catch (error) { next(error); }
}

export async function getGroup(req, res, next) {
  if (!validId(req.params.groupId)) return res.status(400).json({ error: 'Virheellinen ryhmätunniste.' });
  try {
    const group = await findGroup(req.params.groupId, req.user.id);
    if (!group) return res.status(404).json({ error: 'Ryhmää ei löytynyt.' });
    res.json({ group });
  } catch (error) { next(error); }
}

export async function listMyGroups(req, res, next) {
  try {
    res.json({ groups: await getMyGroups(req.user.id) });
  } catch (error) { next(error); }
}

export async function requestJoin(req, res, next) {
  if (!validId(req.params.groupId)) return res.status(400).json({ error: 'Virheellinen ryhmätunniste.' });
  try {
    if (await isGroupMember(req.params.groupId, req.user.id)) {
      return res.status(409).json({ error: 'Olet jo ryhmän jäsen.' });
    }
    const joinRequest = await createJoinRequest(req.params.groupId, req.user.id);
    if (!joinRequest) return res.status(409).json({ error: 'Sinulla on jo avoin liittymispyyntö.' });
    res.status(201).json({ request: joinRequest });
  } catch (error) {
    if (error.code === '23503') return res.status(404).json({ error: 'Ryhmää ei löytynyt.' });
    next(error);
  }
}

export async function listJoinRequests(req, res, next) {
  if (!validId(req.params.groupId)) return res.status(400).json({ error: 'Virheellinen ryhmätunniste.' });
  try {
    const group = await findGroupFounder(req.params.groupId);
    if (!group) return res.status(404).json({ error: 'Ryhmää ei löytynyt.' });
    if (String(group.founder_id) !== String(req.user.id)) {
      return res.status(403).json({ error: 'Vain ryhmän ylläpitäjä voi käsitellä liittymispyyntöjä.' });
    }
    res.json({ requests: await listGroupJoinRequests(req.params.groupId) });
  } catch (error) { next(error); }
}

export async function decideJoinRequest(req, res, next) {
  const { groupId, requestId } = req.params;
  const { decision } = req.body ?? {};
  if (!validId(groupId) || !validId(requestId)) return res.status(400).json({ error: 'Virheellinen tunniste.' });
  if (!['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ error: 'Päätöksen tulee olla approved tai rejected.' });
  }

  try {
    const result = await updateJoinRequest(groupId, requestId, decision, req.user.id);
    if (result.status === 'group-not-found') return res.status(404).json({ error: 'Ryhmää ei löytynyt.' });
    if (result.status === 'forbidden') {
      return res.status(403).json({ error: 'Vain ryhmän ylläpitäjä voi käsitellä liittymispyyntöjä.' });
    }
    if (result.status === 'request-not-found') {
      return res.status(404).json({ error: 'Avoinna olevaa liittymispyyntöä ei löytynyt.' });
    }
    res.json({ request: { id: result.id, status: decision } });
  } catch (error) { next(error); }
}
