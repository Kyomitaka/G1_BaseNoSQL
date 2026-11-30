const mongoose = require('mongoose');
const EntidadEstatal = require('../models/entidadEstatal');

class EntidadEstatalService {

    isValidId(id) {
        return mongoose.Types.ObjectId.isValid(id);
    }

    async createEntidadEstatal(data) {
        const entidades = new EntidadEstatal(data);
        return await entidades.save();
    }

    async getAllEntidadesEstatales() {
        return await EntidadEstatal.find().sort({_id: -1});
    }

    async getEntidadEstatal(nombre) {
        return await EntidadEstatal.aggregate([
            {
                $match: {
                    NOMBRE: nombre
                }
            }
        ]);
    }

    async updateEntidadesEstatales(id, data) {
        if (!this.isValidId(id)) return null;
        return await EntidadEstatal.findByIdAndUpdate(id, data, {
            new: true,
            runValidators: true
        });
    }

    async deleteEntidadesEstatales(id) {
        if (!this.isValidId(id)) return null;
        return await EntidadEstatal.findByIdAndDelete(id);
    }
}

module.exports = new EntidadEstatalService();