const express = require('express');
const router = express.Router();
const controller = require('../controllers/comunicacionController');

router.get('/ninos', controller.obtenerNinos);
router.get('/estadisticas', controller.estadisticas);
router.get('/', controller.listar);
router.get('/:id', controller.obtener);
router.post('/', controller.crear);
router.put('/:id', controller.actualizar);
router.delete('/:id', controller.eliminar);

module.exports = router;
