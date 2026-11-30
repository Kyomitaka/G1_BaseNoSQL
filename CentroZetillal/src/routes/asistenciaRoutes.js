const express = require('express');
const router = express.Router();
const asistenciaController = require('../controllers/asistenciaController');

router.get('/asistencia/mensual/:mes/:anio', asistenciaController.getAsistenciasMensuales);
router.get('/asistencia/mensual/:identificacion/:mes/:anio', asistenciaController.getAsistenciasNinoMensual);
router.get('/asistencia/estadisticas/:mes/:anio', asistenciaController.getEstadisticasMensuales);
router.get('/asistencia/estadisticas/:identificacion/:mes/:anio', asistenciaController.getEstadisticasNino);

router.post('/asistencia', asistenciaController.createAsistencia);
router.get('/asistencia', asistenciaController.getAllAsistencias);
router.get('/asistencia/:identificacion', asistenciaController.getAsistencia);
router.put('/asistencia/:id', asistenciaController.updateAsistencias);
router.delete('/asistencia/:id', asistenciaController.deleteAsistencias);

module.exports = router;