const entidadEstatalService = require('../services/entidadEstatalService');

class EntidadEstatalController {

  async createEntidadEstatal(req, res) {
    try {
      const entidad = await entidadEstatalService.createEntidadEstatal(req.body);
      res.status(201).json(entidad);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async getAllEntidadesEstatales(req, res) {
    try {
      const entidades = await entidadEstatalService.getAllEntidadesEstatales();
      res.json(entidades);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getEntidadEstatal(req, res) {
    try {
      const entidad = await entidadEstatalService.getEntidadEstatal(req.params.nombre);

      if (!entidad.length) {
        return res.status(404).json({ error: 'Entidad estatal no encontrada' });
      }

      res.json(entidad);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async updateEntidadesEstatales(req, res) {
    try {
      const entidad = await entidadEstatalService.updateEntidadesEstatales(req.params.id, req.body);

      if (!entidad) {
        return res.status(404).json({ error: 'Entidad estatal no encontrada' });
      }

      res.json(entidad);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async deleteEntidadesEstatales(req, res) {
    try {
      const entidad = await entidadEstatalService.deleteEntidadesEstatales(req.params.id);

      if (!entidad) {
        return res.status(404).json({ error: 'Entidad estatal no encontrada' });
      }

      res.json({ message: 'Entidad estatal eliminada correctamente' });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }
}

module.exports = new EntidadEstatalController();