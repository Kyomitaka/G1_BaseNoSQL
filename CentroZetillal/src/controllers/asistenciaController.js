const asistenciaService = require('../services/asistenciaService');

class AsistenciaController {

  async createAsistencia(req, res) {
    try {
      const asistencia = await asistenciaService.createAsistencia(req.body);
      res.status(201).json(asistencia);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async getAllAsistencias(req, res) {
    try {
      const asistencias = await asistenciaService.getAllAsistencias();
      res.json(asistencias);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }

  async getAsistencia(req, res) {
    try {
      const asistencia = await asistenciaService.getAsistencia(req.params.identificacion);

      if (!asistencia.length) {
        return res.status(404).json({ error: 'No se encontraron asistencias para este niño' });
      }

      res.json(asistencia);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async updateAsistencias(req, res) {
    try {
      const asistencia = await asistenciaService.updateAsistencias(req.params.id, req.body);

      if (!asistencia) {
        return res.status(404).json({ error: 'Asistencia no encontrada' });
      }

      res.json(asistencia);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async deleteAsistencias(req, res) {
    try {
      const asistencia = await asistenciaService.deleteAsistencias(req.params.id);

      if (!asistencia) {
        return res.status(404).json({ error: 'Asistencia no encontrada' });
      }

      res.json({ message: 'Asistencia eliminada correctamente' });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async getAsistenciasMensuales(req, res) {
    try {
      const asistencias = await asistenciaService.getAsistenciasMensuales(req.params.mes, req.params.anio);

      if (!asistencias.length) {
        return res.status(404).json({ error: 'No se encontraron asistencias para el mes indicado' });
      }

      res.json(asistencias);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async getAsistenciasNinoMensual(req, res) {
    try {
      const asistencias = await asistenciaService.getAsistenciasNinoMensual(req.params.identificacion, req.params.mes, req.params.anio);

      if (!asistencias.length) {
        return res.status(404).json({ error: 'No se encontraron asistencias del niño para el mes indicado' });
      }

      res.json(asistencias);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async getEstadisticasNino(req, res) {
    try {
      const estadisticas = await asistenciaService.getEstadisticasNino(req.params.identificacion, req.params.mes, req.params.anio);

      if (!estadisticas.length) {
        return res.status(404).json({ error: 'No se encontraron estadísticas del niño para el mes indicado' });
      }

      res.json(estadisticas);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }

  async getEstadisticasMensuales(req, res) {
    try {
      const estadisticas = await asistenciaService.getEstadisticasMensuales(req.params.mes, req.params.anio);

      if (!estadisticas.length) {
        return res.status(404).json({ error: 'No se encontraron estadísticas para el mes indicado' });
      }

      res.json(estadisticas);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  }
}

module.exports = new AsistenciaController();