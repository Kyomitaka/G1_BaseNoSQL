const mongoose = require('mongoose');

const rolesSchema = new mongoose.Schema({
    DESCRIPCION: String
}, {collection: 'Roles'});

module.exports = mongoose.model('Roles', rolesSchema);