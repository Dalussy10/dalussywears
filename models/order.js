const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({

    orderNumber: Number,

    customerName: String,

    email: String,

    phone: String,

    address: String,

    items: [],

    subtotal: Number,

    deliveryFee: Number,

    discount: {
        type: Number,
        default: 0
    },

    couponCode: String,

    total: Number,

    paymentMethod: String,

    paymentStatus: {
        type: String,
        default: "Pending"
    },

    status: {
        type: String,
        default: "Processing"
    },

    createdAt: {
        type: Date,
        default: Date.now
    }

});

module.exports = mongoose.model("Order", orderSchema);