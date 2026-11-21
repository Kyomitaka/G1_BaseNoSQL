// src/controllers/itemController.js
const itemService = require('../services/itemService');
 
class ItemController {

  // Crear una actividad
  async createActividad(req, res) {
    try {
      const actividad = await itemService.createItem(req.body);
      res.status(201).json(actividad);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  // Listar todas las actividades
  async getAllItems(req, res) {
    try {
      const items = await itemService.getAllItems();
      res.json(items);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  // Ver una actividad por ID
  async getActividad(req, res) {
    try {
      const actividad = await itemService.getItem(req.params.id);
      if (!actividad) {
        return res.status(404).json({ error: 'Actividad no encontrada' });
      }
      res.json(actividad);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  // Editar una actividad por ID
  async updateActividad(req, res) {
    try {
      const actividad = await itemService.updateItem(req.params.id, req.body);
      if (!actividad) {
        return res.status(404).json({ error: 'Actividad no encontrada' });
      }
      res.json(actividad);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  // Eliminar una actividad por ID
  async deleteActividad(req, res) {
    try {
      const actividad = await itemService.deleteItem(req.params.id);
      if (!actividad) {
        return res.status(404).json({ error: 'Actividad no encontrada' });
      }
      res.json({ message: 'Actividad eliminada correctamente' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
 
}
 
module.exports = new ItemController();