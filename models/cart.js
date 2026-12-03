import mongoose from "mongoose";

const cartSchema = new mongoose.Schema({
    userId: {
        type: String,
        required: true
    },
    products: [
        {
            id: Number,
            title: String,
            price: Number,
            image: String,
            quantity: Number
        }
    ]
});

const cart = mongoose.model("cart", cartSchema);

export default cart;