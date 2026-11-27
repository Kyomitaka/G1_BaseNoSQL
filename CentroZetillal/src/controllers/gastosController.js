// src/controllers/gastosController.js
const gastosService = require('../services/gastosService');

class GastosController {

  // Crear un gasto
  async createGastos(req, res) {
    try {
      const gastos = await gastosService.createGastos(req.body);
      res.status(201).json(gastos);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  // Listar todos los gastos
  async getAllGastos(req, res) {
    try {
      const gastos = await gastosService.getAllGastos();
      res.json(gastos);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  // Ver un gasto por ID
  async getGastos(req, res) {
    try {
      const gastos = await gastosService.getGastos(req.params.id);
      if (!gastos) {
        return res.status(404).json({ error: 'Gasto no encontrado' });
      }
      res.json(gastos);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  // Editar un gasto por ID
  async updateGastos(req, res) {
    try {
      const gastos = await gastosService.updateGastos(req.params.id, req.body);
      if (!gastos) {
        return res.status(404).json({ error: 'Gasto no encontrado' });
      }
      res.json(gastos);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  // Eliminar un gasto por ID
  async deleteGastos(req, res) {
    try {
      const gastos = await gastosService.deleteGastos(req.params.id);
      if (!gastos) {
        return res.status(404).json({ error: 'Gasto no encontrado' });
      }
      res.json({ message: 'Gasto eliminado correctamente' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

}

module.exports = new GastosController();