const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({

    name: String,

    category: String,

    brand: String,

    price: Number,

    stock: Number,

    sizes: [String],

    description: String,

    image: String,

    featured: Boolean

}, {
    timestamps: true
});

module.exports = mongoose.model("Product", productSchema);