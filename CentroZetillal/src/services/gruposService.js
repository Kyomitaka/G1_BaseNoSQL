
// src/services/gruposService.js
const mongoose = require('mongoose');
const Grupo = require('../models/grupo');
const Matricula = require('../models/matricula');

class GruposService {


  isValidId(id) {
    return mongoose.Types.ObjectId.isValid(id);
  }

  
  async asignarIdsGrupos() {
    const grupos = await Grupo.find().sort({
      FECHA_REGISTRO: 1,
      _id: 1
    });

    let siguienteId = 1;

    for (const grupo of grupos) {
      if (grupo.ID_GRUPO) {
        siguienteId = Math.max(siguienteId, grupo.ID_GRUPO + 1);
      }
    }

    for (const grupo of grupos) {
      if (!grupo.ID_GRUPO) {
        grupo.ID_GRUPO = siguienteId;
        await grupo.save();
        siguienteId++;
      }
    }
  }


  async createGrupo(data) {
    await this.asignarIdsGrupos();

    const ultimoGrupo = await Grupo.findOne().sort({ ID_GRUPO: -1 });
    const nuevoId = ultimoGrupo ? ultimoGrupo.ID_GRUPO + 1 : 1;

    const grupo = new Grupo({
      ...data,
      ID_GRUPO: nuevoId,
      FECHA_REGISTRO: data.FECHA_REGISTRO || new Date()
    });

    return await grupo.save();
  }


  async getAllGrupos() {
    await this.asignarIdsGrupos();

    return await Grupo.find().sort({ ID_GRUPO: 1 });
  }

 
  async getGrupo(id) {
    if (!this.isValidId(id)) return null;

    await this.asignarIdsGrupos();

    return await Grupo.findById(id);
  }

 
  async updateGrupo(id, data) {
    if (!this.isValidId(id)) return null;

    await this.asignarIdsGrupos();

  
    const datosActualizados = { ...data };
    delete datosActualizados.ID_GRUPO;

    return await Grupo.findByIdAndUpdate(id, datosActualizados, {
      new: true,
      runValidators: true
    });
  }

 
  async deleteGrupo(id) {
    if (!this.isValidId(id)) return null;

    const grupo = await Grupo.findById(id);
    if (!grupo) return null;

    
    const matricula = await Matricula.findOne({
      ID_GRUPO: grupo.ID_GRUPO
    });

    if (matricula) {
      throw new Error(
        'No se puede eliminar el grupo porque tiene matrículas asociadas.'
      );
    }

    return await Grupo.findByIdAndDelete(id);
  }

}

module.exports = new GruposService();
