// src/routes/personaRoutes.js
const express = require('express');
const router = express.Router();
const personaController = require('../controllers/personaController');

router.post('/personas', personaController.createPersona);
router.get('/personas', personaController.getAllPersonas);
router.get('/personas/:id', personaController.getPersona);
router.put('/personas/:id', personaController.updatePersona);
router.delete('/personas/:id', personaController.deletePersona);

module.exports = router;