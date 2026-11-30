const express = require('express');
const router = express.Router();
const usuarioController = require('../controllers/usuarioController');

router.put('/usuario/:username/rol', usuarioController.asignarRol);
router.get('/usuario/rol/:descripcion', usuarioController.getUsuariosPorRol);

router.post('/usuario', usuarioController.createUsuario);
router.get('/usuario', usuarioController.getAllUsuarios);
router.get('/usuario/:username', usuarioController.getUsuario);
router.put('/usuario/:id', usuarioController.updateUsuarios);
router.delete('/usuario/:id', usuarioController.deleteUsuarios);

module.exports = router;