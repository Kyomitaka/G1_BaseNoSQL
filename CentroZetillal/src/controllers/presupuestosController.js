
const presupuestosService = require('../services/presupuestosService');

class PresupuestosController {

  async createPresupuesto(req, res) {
    try {
      const presupuesto = await presupuestosService.createPresupuesto(req.body);
      res.status(201).json(presupuesto);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async getAllPresupuestos(req, res) {
    try {
      const presupuestos = await presupuestosService.getAllPresupuestos();
      res.json(presupuestos);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getPresupuesto(req, res) {
    try {
      const presupuesto = await presupuestosService.getPresupuesto(req.params.id);

      if (!presupuesto) {
        return res.status(404).json({ error: 'Presupuesto no encontrado' });
      }

      res.json(presupuesto);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async updatePresupuesto(req, res) {
    try {
      const presupuesto = await presupuestosService.updatePresupuesto(
        req.params.id,
        req.body
      );

      if (!presupuesto) {
        return res.status(404).json({ error: 'Presupuesto no encontrado' });
      }

      res.json(presupuesto);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async deletePresupuesto(req, res) {
    try {
      const presupuesto = await presupuestosService.deletePresupuesto(req.params.id);

      if (!presupuesto) {
        return res.status(404).json({ error: 'Presupuesto no encontrado' });
      }

      res.json({ message: 'Presupuesto eliminado correctamente' });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async getEntidades(req, res) {
    try {
      const entidades = await presupuestosService.getEntidades();
      res.json(entidades);
    } catch (err) {
      console.error('Error al obtener entidades estatales:', err);
      res.status(500).json({ error: err.message });
    }
  }
}

module.exports = new PresupuestosController();
