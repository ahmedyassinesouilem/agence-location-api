import * as rentalService from '../services/rental.service.js';

export const list = async (req, res) => res.json(await rentalService.list(req.user, req.query));
export const recent = async (req, res) =>
  res.json(await rentalService.recent(req.user, req.query.limit));
export const get = async (req, res) => res.json(await rentalService.get(req.user, req.params.id));
export const create = async (req, res) =>
  res.status(201).json(await rentalService.create(req.user, req.body));
export const confirm = async (req, res) =>
  res.json(await rentalService.confirm(req.user, req.params.id));
export const complete = async (req, res) =>
  res.json(await rentalService.complete(req.user, req.params.id));
export const cancel = async (req, res) =>
  res.json(await rentalService.cancel(req.user, req.params.id));