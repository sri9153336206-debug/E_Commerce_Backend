import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
import Cart from "./models/cart.js";

const app = express();
app.use(express.json());
app.use(cors());

mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
})
.then(() => {
    console.log("MongoDB Connected Successfully");
})
.catch((error) => {
    console.log("MongoDB Connection Error:", error);
});

// Store OTP temporarily
const otpStore = new Map();

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "sri9153336206@gmail.com",
    pass: "tmun bdsc ybnz cpox",
  },
});

app.get("/", (req, res) => {
    try {
        res.send("Welcome to the E-commerce API");
    } catch (error) {
        res.status(500).json({
            message: "Error loading the API"
        });
    }
});

// Get user's cart
app.get("/api/cart/:userId", async (req, res) => {
    try {
        const cart = await Cart.findOne({
            userId: req.params.userId
        });

        res.json(cart || { products: [] });

    } catch (error) {
        res.status(500).json({
            message: "Error fetching cart"
        });
    }
});

// Add product to cart
app.post("/api/cart/:userId", async (req, res) => {
    try {
        const { product, quantity } = req.body;
        const userId = req.params.userId;

        let cart = await Cart.findOne({ userId });

        if (!cart) {
            cart = new Cart({
                userId,
                products: []
            });
        }

        const existingProduct = cart.products.find(
            item => item.id === product.id
        );

        if (existingProduct) {
            existingProduct.quantity += quantity;
        } else {
            cart.products.push({
                ...product,
                quantity
            });
        }

        await cart.save();

        res.json({
            message: "Product added to cart successfully",
            cart
        });

    } catch (error) {
        res.status(500).json({
            message: "Error adding product to cart"
        });
    }
});

// Update product quantity
app.put("/api/cart/:userId/:productId", async (req, res) => {
    try {
        const { userId, productId } = req.params;
        const { quantity } = req.body;

        const cart = await Cart.findOne({ userId });

        if (!cart) {
            return res.status(404).json({
                message: "Cart not found"
            });
        }

        const product = cart.products.find(
            item => item.id === Number(productId)
        );

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        if (quantity < 1) {
            return res.status(400).json({
                message: "Quantity must be at least 1"
            });
        }

        product.quantity = quantity;

        await cart.save();

        res.json({
            message: "Quantity updated successfully",
            cart
        });

    } catch (error) {
        res.status(500).json({
            message: "Error updating quantity"
        });
    }
});

// Remove product from cart
app.delete("/api/cart/:userId/:productId", async (req, res) => {
    try {
        const { userId, productId } = req.params;

        const cart = await Cart.findOne({ userId });

        if (!cart) {
            return res.status(404).json({
                message: "Cart not found"
            });
        }

        cart.products = cart.products.filter(
            item => item.id !== Number(productId)
        );

        await cart.save();

        res.json({
            message: "Product removed successfully",
            cart
        });

    } catch (error) {
        res.status(500).json({
            message: "Error removing product"
        });
    }
});

// Clear entire cart
app.delete("/api/cart/:userId", async (req, res) => {
    try {
        const cart = await Cart.findOne({
            userId: req.params.userId
        });

        if (!cart) {
            return res.json({
                message: "Cart is already empty"
            });
        }

        cart.products = [];

        await cart.save();

        res.json({
            message: "Cart cleared successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Error clearing cart"
        });
    }
});


// API 1: Send OTP
app.post('/send-otp', async(req, res) => {
    const{email} = req.body;
    let otp = Math.floor(1000 + Math.random() * 9000);
    console.log(otp);

    // Store OTP with expiry time (5 minutes)
        otpStore.set(email, {
            otp: otp,
            expiresAt: Date.now() + 5 * 60 * 1000
        });

    await transporter.sendMail({
        from: "sri9153336206@gmail.com",
        to: email,
        subject: "Your verification code",
        html: `<h1>Your OTP is: ${otp}</h1>`
    })
    res.json({
        message: "OTP sent successfully"
    })

});


// API 2: Verify OTP
app.post('/verify-otp', (req, res) => {

    const { email, otp } = req.body;

    // Check whether OTP exists
    const storedData = otpStore.get(email);

    if (!storedData) {
        return res.status(400).json({
            message: "Please request OTP first"
        });
    }

    // Check OTP expiry
    if (Date.now() > storedData.expiresAt) {
        otpStore.delete(email);

        return res.status(400).json({
            message: "OTP has expired. Please request a new OTP"
        });
    }

    // Compare OTP
    if (storedData.otp !== Number(otp)) {
        return res.status(400).json({
            message: "Invalid OTP"
        });
    }

    // Delete OTP after successful verification
    otpStore.delete(email);

    res.json({
        message: "OTP verified successfully"
    });

});



app.listen(process.env.PORT, () => {
    console.log(`Server is running on port ${process.env.PORT}`);
});
