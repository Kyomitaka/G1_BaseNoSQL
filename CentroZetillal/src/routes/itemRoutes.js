// src/routes/itemRoutes.js
const express = require('express');
const router = express.Router();
const itemController = require('../controllers/itemController');

router.post('/actividades', itemController.createActividad);
router.get('/actividades', itemController.getAllItems);
router.get('/actividades/:id', itemController.getActividad);
router.put('/actividades/:id', itemController.updateActividad);
router.delete('/actividades/:id', itemController.deleteActividad);
 
module.exports = router;