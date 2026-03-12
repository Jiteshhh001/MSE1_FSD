// ============================================================
//  Store Inventory Management System — server.js
//  Stack: Node.js + Express + MongoDB (Mongoose)
// ============================================================

const express = require("express");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();
app.use(express.json());

// ============================================================
// 1. DATABASE CONNECTION
// ============================================================
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => {
    console.error("❌ MongoDB Connection Failed:", err.message);
    process.exit(1);
  });

// ============================================================
// 2. PRODUCT SCHEMA & MODEL
// ============================================================
const productSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      unique: true,
      default: () => "PRD-" + Math.random().toString(36).substr(2, 6).toUpperCase(),
    },
    productName: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    productCode: {
      type: String,
      required: [true, "Product code is required"],
      unique: true,
      trim: true,
      uppercase: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: ["Electronics", "Clothing", "Food", "Furniture", "Sports", "Beauty", "Toys", "Other"],
        message: "{VALUE} is not a valid category",
      },
    },
    supplierName: {
      type: String,
      required: [true, "Supplier name is required"],
      trim: true,
    },
    quantityInStock: {
      type: Number,
      required: [true, "Quantity in stock is required"],
      min: [0, "Quantity must be a non-negative number"],
    },
    reorderLevel: {
      type: Number,
      required: [true, "Reorder level is required"],
      min: [1, "Reorder level must be greater than 0"],
    },
    unitPrice: {
      type: Number,
      required: [true, "Unit price is required"],
      min: [0.01, "Unit price must be a positive value"],
    },
    manufactureDate: {
      type: Date,
      required: [true, "Manufacture date is required"],
    },
    productType: {
      type: String,
      required: [true, "Product type is required"],
      enum: {
        values: ["Perishable", "Non-Perishable"],
        message: "{VALUE} is not a valid product type",
      },
    },
    status: {
      type: String,
      enum: ["Available", "Out of Stock"],
      default: "Available",
    },
  },
  {
    timestamps: true,
  }
);

const Product = mongoose.model("Product", productSchema);

// ============================================================
// 3. ROUTE HANDLERS
// ============================================================

// ── POST /products — Add new product ─────────────────────────
app.post("/products", async (req, res, next) => {
  try {
    const product = new Product(req.body);
    const saved = await product.save();
    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: saved,
    });
  } catch (err) {
    next(err);
  }
});

// ── GET /products/search?name=xyz — Search by name ───────────
// NOTE: Defined BEFORE /:id to avoid route conflict
app.get("/products/search", async (req, res, next) => {
  try {
    const { name } = req.query;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Provide a name query parameter. e.g. ?name=rice",
      });
    }

    const products = await Product.find({
      productName: { $regex: name, $options: "i" },
    });

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No products found matching the name",
      });
    }

    res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (err) {
    next(err);
  }
});

// ── GET /products/category?cat=xyz — Filter by category ──────
// NOTE: Defined BEFORE /:id to avoid route conflict
app.get("/products/category", async (req, res, next) => {
  try {
    const { cat } = req.query;

    if (!cat) {
      return res.status(400).json({
        success: false,
        message: "Provide a category query parameter. e.g. ?cat=Electronics",
      });
    }

    const products = await Product.find({
      category: { $regex: cat, $options: "i" },
    });

    if (products.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No products found in this category",
      });
    }

    res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (err) {
    next(err);
  }
});

// ── GET /products — Get all products ─────────────────────────
app.get("/products", async (req, res, next) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (err) {
    next(err);
  }
});

// ── GET /products/:id — Get product by ID ────────────────────
app.get("/products/:id", async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product not found with ID: ${req.params.id}`,
      });
    }
    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
});

// ── PUT /products/:id — Update product ───────────────────────
app.put("/products/:id", async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );
    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product not found with ID: ${req.params.id}`,
      });
    }
    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (err) {
    next(err);
  }
});

// ── DELETE /products/:id — Delete product ────────────────────
app.delete("/products/:id", async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: `Product not found with ID: ${req.params.id}`,
      });
    }
    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      data: {},
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// 4. GLOBAL ERROR HANDLING MIDDLEWARE
// ============================================================
app.use((err, req, res, next) => {
  console.error(" Error:", err.message);

  // Mongoose Validation Error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: messages });
  }

  // Duplicate Key Error (e.g. duplicate productCode)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({
      success: false,
      message: `Duplicate value: '${err.keyValue[field]}' already exists for field '${field}'`,
    });
  }

  // Bad ObjectId
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid ID format: ${err.value}`,
    });
  }

  // Generic Server Error
  res.status(500).json({
    success: false,
    message: "Internal Server Error",
    error: err.message,
  });
});

// ============================================================
// 5. START SERVER
// ============================================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(` Server running on http://localhost:${PORT}`);
});