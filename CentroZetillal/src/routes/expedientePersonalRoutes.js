
const express = require('express');
const router = express.Router();

const controller = require('../controllers/expedientePersonalController');

// Consultar personas registradas
router.get('/expediente-personal/personas', (req, res) =>
    controller.getPersonas(req, res)
);

// Registrar expediente
router.post('/expediente-personal', (req, res) =>
    controller.create(req, res)
);

// Consultar todos los expedientes
router.get('/expediente-personal', (req, res) =>
    controller.getAll(req, res)
);

// Consultar expediente por ID
router.get('/expediente-personal/:id', (req, res) =>
    controller.getOne(req, res)
);

// Actualizar expediente
router.put('/expediente-personal/:id', (req, res) =>
    controller.update(req, res)
);

// Eliminar expediente
router.delete('/expediente-personal/:id', (req, res) =>
    controller.delete(req, res)
);

module.exports = router;
