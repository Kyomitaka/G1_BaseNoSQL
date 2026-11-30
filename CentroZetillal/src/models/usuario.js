const mongoose = require('mongoose');

const usuarioSchema = new mongoose.Schema({
    EMAIL: String,
    USERNAME: String,
    CONTRASENA: String,
    FECHA_REGISTRO: Date
}, {collection: 'Usuario'});

module.exports = mongoose.model('Usuario', usuarioSchema);