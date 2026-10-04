const mongoose = require("mongoose");

const addressSchema = new mongoose.Schema({

    customerName: String,

    email: String,

    phone: String,

    address: String,

    city: String,

    state: String,

    country: {
        type: String,
        default: "Nigeria"
    },

    isDefault: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true
});

module.exports = mongoose.model("Address", addressSchema);