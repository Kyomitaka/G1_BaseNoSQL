
const express = require('express');
const router = express.Router();
const presupuestosController = require('../controllers/presupuestosController');

router.get('/presupuestos/entidades-estatales', presupuestosController.getEntidades);

router.post('/presupuestos', presupuestosController.createPresupuesto);
router.get('/presupuestos', presupuestosController.getAllPresupuestos);
router.get('/presupuestos/:id', presupuestosController.getPresupuesto);
router.put('/presupuestos/:id', presupuestosController.updatePresupuesto);
router.delete('/presupuestos/:id', presupuestosController.deletePresupuesto);

module.exports = router;
