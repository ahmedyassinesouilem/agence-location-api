import * as statisticsService from '../services/statistics.service.js';

export const general = async (req, res) => res.json(await statisticsService.general());
export const reservations = async (req, res) =>
  res.json(await statisticsService.reservations(req.query.year));