const mongoose = require("mongoose");

const couponSchema = new mongoose.Schema({

    code: {
        type: String,
        unique: true,
        uppercase: true
    },

    discountType: {
        type: String,
        enum: ["percentage", "fixed"],
        default: "percentage"
    },

    discountValue: {
        type: Number,
        required: true
    },

    minimumOrder: {
        type: Number,
        default: 0
    },

    usageLimit: {
        type: Number,
        default: 0
    },

    usedCount: {
        type: Number,
        default: 0
    },

    active: {
        type: Boolean,
        default: true
    },

    expiresAt: Date

}, {
    timestamps: true
});

module.exports = mongoose.model("Coupon", couponSchema);