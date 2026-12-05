
const express = require('express');
const router = express.Router();

const expedienteNinoController = require('../controllers/expedienteNinoController');

// Obtener niños disponibles para crear expedientes
router.get('/personas', expedienteNinoController.obtenerNinosDisponibles);

// Obtener todos los expedientes
router.get('/', expedienteNinoController.obtenerExpedientes);

// Obtener un expediente específico
router.get('/:id', expedienteNinoController.obtenerExpedientePorId);

// Crear un expediente
router.post('/', expedienteNinoController.crearExpediente);

// Actualizar un expediente
router.put('/:id', expedienteNinoController.actualizarExpediente);

// Eliminar un expediente
router.delete('/:id', expedienteNinoController.eliminarExpediente);

module.exports = router;
