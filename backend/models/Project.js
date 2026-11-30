import mongoose from "mongoose";

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
    },
    area: {
      type: String,
      required: [true, "Area is required"],
    },
    description: {
      type: String,
    },
    status: {
      type: String,
      enum: ["upcoming", "in-progress", "completed"],
      default: "upcoming",
    },
    features: {
      type: [String],
    },

    price: {
      type: Number,
      required: true,
      min: [1, "Project price must be greater than zero"],
      validate: {
        validator: Number.isFinite,
        message: "Invalid project price",
      },
    },

    minDownPayment: {
      type: Number,
      default: 0,
      min: [0, "Down payment cannot be negative"],
      validate: {
        validator: function (value) {
          return Number.isFinite(value) && value <= this.price;
        },
        message: "Down payment cannot exceed project price",
      },
    },

    emiMonths: {
      type: Number,
      default: 12,
      min: [1, "EMI duration must be at least 1 month"],
      validate: {
        validator: Number.isInteger,
        message: "EMI duration must be a whole number",
      },
    },

    location: {
      type: String,
    },
    image: {
      type: String,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true },
);

const Project = mongoose.model("Project", projectSchema);
export default Project;
