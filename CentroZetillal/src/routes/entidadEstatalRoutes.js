const express = require('express');
const router = express.Router();
const entidadEstatalController = require('../controllers/entidadEstatalController');

router.post('/entidadEstatal', entidadEstatalController.createEntidadEstatal);
router.get('/entidadEstatal', entidadEstatalController.getAllEntidadesEstatales);
router.get('/entidadEstatal/:nombre', entidadEstatalController.getEntidadEstatal);
router.put('/entidadEstatal/:id', entidadEstatalController.updateEntidadesEstatales);
router.delete('/entidadEstatal/:id', entidadEstatalController.deleteEntidadesEstatales);

module.exports = router;