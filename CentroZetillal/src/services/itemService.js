// src/services/itemService.js
const mongoose = require('mongoose');
const Item = require('../models/item');
 
class ItemService {
  isValidId(id) {
    return mongoose.Types.ObjectId.isValid(id);
  }
  
  async createItem(data) {
    const item = new Item(data);
    return await item.save();
  }

  async getAllItems() {
    return await Item.find().sort({ _id: -1 });
  }

  async getItem(id) {
    if (!this.isValidId(id)) return null;
    return await Item.findById(id);
  }

  async updateItem(id, data) {
    if (!this.isValidId(id)) return null;
    return await Item.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true
    });
  }

  async deleteItem(id) {
    if (!this.isValidId(id)) return null;
    return await Item.findByIdAndDelete(id);
  }
}
 
module.exports = new ItemService();