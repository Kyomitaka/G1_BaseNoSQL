// src/controllers/personaController.js
const personaService = require('../services/personaService');

class PersonaController {

  // Crear una persona
  async createPersona(req, res) {
    try {
      const persona = await personaService.createPersona(req.body);
      res.status(201).json(persona);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  // Listar todas las personas
  async getAllPersonas(req, res) {
    try {
      const personas = await personaService.getAllPersonas();
      res.json(personas);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  // Ver una persona por ID
  async getPersona(req, res) {
    try {
      const persona = await personaService.getPersona(req.params.id);
      if (!persona) {
        return res.status(404).json({ error: 'Persona no encontrada' });
      }
      res.json(persona);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  // Editar una persona por ID
  async updatePersona(req, res) {
    try {
      const persona = await personaService.updatePersona(req.params.id, req.body);
      if (!persona) {
        return res.status(404).json({ error: 'Persona no encontrada' });
      }
      res.json(persona);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  // Eliminar una persona por ID
  async deletePersona(req, res) {
    try {
      const persona = await personaService.deletePersona(req.params.id);
      if (!persona) {
        return res.status(404).json({ error: 'Persona no encontrada' });
      }
      res.json({ message: 'Persona eliminada correctamente' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

}

module.exports = new PersonaController();