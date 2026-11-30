const mongoose = require('mongoose');
const Usuario = require('../models/usuario');
const Roles = require('../models/roles');

class UsuarioService {

    isValidId(id) {
        return mongoose.Types.ObjectId.isValid(id);
    }

    async createUsuario(data) {
        const usuarios = new Usuario(data);
        const usuario = await usuarios.save();
        return await Usuario.findById(usuario._id).select('-CONTRASENA');
    }

    async getAllUsuarios() {
        return await Usuario.find().select('-CONTRASENA').sort({_id: -1});
    }

    async getUsuario(username) {
        return await Usuario.aggregate([
            {
                $match: {
                    USERNAME: username
                }
            },
            {
                $project: {
                    CONTRASENA: 0
                }
            }
        ]);
    }

    async updateUsuarios(id, data) {
        if (!this.isValidId(id)) return null;

        return await Usuario.findByIdAndUpdate(id, data, {
            new: true,
            runValidators: true
        }).select('-CONTRASENA');
    }

    async deleteUsuarios(id) {
        if (!this.isValidId(id)) return null;
        return await Usuario.findByIdAndDelete(id).select('-CONTRASENA');
    }

    async asignarRol(username, descripcion) {
        const rol = await Roles.findOne({
            DESCRIPCION: descripcion
        });

        if (!rol) return null;

        return await Usuario.findOneAndUpdate(
            { USERNAME: username },
            { ROL: descripcion },
            {
                new: true,
                runValidators: true
            }
        ).select('-CONTRASENA');
    }

    async getUsuariosPorRol(descripcion) {
        return await Usuario.aggregate([
            {
                $match: {
                    ROL: descripcion
                }
            },
            {
                $project: {
                    CONTRASENA: 0
                }
            }
        ]);
    }
}

module.exports = new UsuarioService();