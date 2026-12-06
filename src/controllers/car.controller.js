import * as carService from '../services/car.service.js';

export const list = async (req, res) => res.json(await carService.list(req.user, req.query));
export const get = async (req, res) => res.json(await carService.get(req.user, req.params.id));
export const create = async (req, res) => res.status(201).json(await carService.create(req.body));
export const update = async (req, res) =>
  res.json(await carService.update(req.user, req.params.id, req.body));
export const assign = async (req, res) =>
  res.json(await carService.assign(req.params.id, req.body.employeeId));
export const remove = async (req, res) => {
  await carService.remove(req.params.id);
  res.json({ message: 'Voiture supprimée' });
};