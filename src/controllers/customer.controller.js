import * as customerService from '../services/customer.service.js';

export const list = async (req, res) => res.json(await customerService.list(req.user, req.query));
export const get = async (req, res) => res.json(await customerService.get(req.user, req.params.id));
export const create = async (req, res) =>
  res.status(201).json(await customerService.create(req.body));
export const update = async (req, res) =>
  res.json(await customerService.update(req.user, req.params.id, req.body));
export const remove = async (req, res) => {
  await customerService.remove(req.params.id);
  res.json({ message: 'Client supprimé' });
};