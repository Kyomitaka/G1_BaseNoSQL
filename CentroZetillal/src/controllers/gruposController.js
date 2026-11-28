
const gruposService = require('../services/gruposService');

class GruposController {

  // Registrar un grupo
  async createGrupo(req, res) {
    try {
      const grupo = await gruposService.createGrupo(req.body);

      res.status(201).json(grupo);

    } catch (err) {
      console.error('Error al crear grupo:', err);
      res.status(400).json({ error: err.message });
    }
  }

  // Consultar todos los grupos
  async getAllGrupos(req, res) {
    console.log('1. PETICION RECIBIDA EN GRUPOS CONTROLLER');

    try {
      console.log(
        '2. Metodo getAllGrupos:',
        typeof gruposService.getAllGrupos
      );

      const grupos = await gruposService.getAllGrupos();

      console.log('3. Registros encontrados:', grupos.length);

      res.json(grupos);

    } catch (err) {
      console.error('4. ERROR EN GRUPOS CONTROLLER:', err);
      res.status(500).json({ error: err.message });
    }
  }

  // Consultar un grupo por ID
  async getGrupo(req, res) {
    try {
      const grupo = await gruposService.getGrupo(req.params.id);

      if (!grupo) {
        return res.status(404).json({
          error: 'Grupo no encontrado'
        });
      }

      res.json(grupo);

    } catch (err) {
      console.error('Error al consultar grupo:', err);
      res.status(400).json({ error: err.message });
    }
  }

  // Actualizar un grupo
  async updateGrupo(req, res) {
    try {
      const grupo = await gruposService.updateGrupo(
        req.params.id,
        req.body
      );

      if (!grupo) {
        return res.status(404).json({
          error: 'Grupo no encontrado'
        });
      }

      res.json(grupo);

    } catch (err) {
      console.error('Error al actualizar grupo:', err);
      res.status(400).json({ error: err.message });
    }
  }

  // Eliminar un grupo
  async deleteGrupo(req, res) {
    try {
      const grupo = await gruposService.deleteGrupo(req.params.id);

      if (!grupo) {
        return res.status(404).json({
          error: 'Grupo no encontrado'
        });
      }

      res.json({
        message: 'Grupo eliminado correctamente'
      });

    } catch (err) {
      console.error('Error al eliminar grupo:', err);
      res.status(400).json({ error: err.message });
    }
  }
}

module.exports = new GruposController();
