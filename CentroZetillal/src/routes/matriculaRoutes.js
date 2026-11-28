
const express = require('express');
const router = express.Router();
const matriculaController = require('../controllers/matriculaController');

router.get('/matricula/grupos-disponibles', matriculaController.getGrupos);

router.post('/matricula', matriculaController.createMatricula);
router.get('/matricula', matriculaController.getAllMatriculas);
router.get('/matricula/:id', matriculaController.getMatricula);
router.put('/matricula/:id', matriculaController.updateMatricula);
router.delete('/matricula/:id', matriculaController.deleteMatricula);

module.exports = router;
