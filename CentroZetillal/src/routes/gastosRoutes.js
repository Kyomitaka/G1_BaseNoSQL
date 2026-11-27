// src/routes/gastosRoutes.js
const express = require('express');
const router = express.Router();
const gastosController = require('../controllers/gastosController');

router.post('/gastos', gastosController.createGastos);
router.get('/gastos', gastosController.getAllGastos);
router.get('/gastos/:id', gastosController.getGastos);
router.put('/gastos/:id', gastosController.updateGastos);
router.delete('/gastos/:id', gastosController.deleteGastos);

module.exports = router;