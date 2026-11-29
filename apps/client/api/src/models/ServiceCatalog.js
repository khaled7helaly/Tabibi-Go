const mongoose = require("mongoose");

const serviceCatalogSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    professionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Profession",
      required: true,
      index: true
    },
    description: {
      type: String,
      trim: true,
      default: null
    },
    durationOptions: {
      type: [Number],
      default: [30, 60, 90]
    },
    priceReference: {
      type: {
        type: String,
        enum: ["fixed", "range", "min", "max", null],
        default: null
      },
      min: { type: Number, default: null },
      max: { type: Number, default: null }
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  {
    timestamps: true
  }
);

// No unique index here: the Admin API owns this shared collection (SCHEMA.md 4.11). Its rows have no
// professionId/name, so a unique { professionId, name } index would allow only one Admin catalog item.

const ServiceCatalog = mongoose.model(
  "ServiceCatalog",
  serviceCatalogSchema,
  "servicecatalogs"
);

module.exports = ServiceCatalog;
