
const matriculaService = require('../services/matriculaService');

class MatriculaController {

  async createMatricula(req, res) {
    try {
      const matricula = await matriculaService.createMatricula(req.body);
      res.status(201).json(matricula);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async getAllMatriculas(req, res) {
    try {
      const matriculas = await matriculaService.getAllMatriculas();
      res.json(matriculas);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getMatricula(req, res) {
    try {
      const matricula = await matriculaService.getMatricula(req.params.id);

      if (!matricula) {
        return res.status(404).json({ error: 'Matrícula no encontrada' });
      }

      res.json(matricula);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async updateMatricula(req, res) {
    try {
      const matricula = await matriculaService.updateMatricula(
        req.params.id,
        req.body
      );

      if (!matricula) {
        return res.status(404).json({ error: 'Matrícula no encontrada' });
      }

      res.json(matricula);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async deleteMatricula(req, res) {
    try {
      const matricula = await matriculaService.deleteMatricula(req.params.id);

      if (!matricula) {
        return res.status(404).json({ error: 'Matrícula no encontrada' });
      }

      res.json({ message: 'Matrícula eliminada correctamente' });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async getGrupos(req, res) {
    try {
      const grupos = await matriculaService.getGrupos();
      res.json(grupos);
    } catch (err) {
      console.error('Error al obtener grupos disponibles:', err);
      res.status(500).json({ error: err.message });
    }
  }
}

module.exports = new MatriculaController();
