import * as userService from '../services/user.service.js';

const ROLES = ['ADMIN', 'EMPLOYEE', 'CLIENT'];

export const list = async (req, res) => {
  const role = ROLES.includes(req.query.role) ? req.query.role : undefined; // ?role=EMPLOYEE
  res.json(await userService.list(role));
};

export const get = async (req, res) => res.json(await userService.get(req.params.id));

export const create = async (req, res) => res.status(201).json(await userService.create(req.body));

export const update = async (req, res) =>
  res.json(await userService.update(req.user, req.params.id, req.body));

export const remove = async (req, res) => {
  await userService.remove(req.user, req.params.id);
  res.json({ message: 'Utilisateur supprimé' });
};