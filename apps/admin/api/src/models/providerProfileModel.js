// A provider's professional profile (who the provider is). One profile per User, created by the Client API.
// The Admin API reads it while reviewing an application. Fields follow SCHEMA.md.

const mongoose = require('mongoose');

const providerProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    profilePhoto: String, // URL to an external file
    bio: String,
    location: String,
    professionId: mongoose.Schema.Types.ObjectId, // professions are not built yet, so no ref
    specializationIds: { type: [mongoose.Schema.Types.ObjectId], default: undefined },
    yearsOfExperience: { type: Number, min: 0 },
    education: String,
    certifications: String,
    professionalLicense: String,
    previousExperience: String,
    serviceArea: String,
    availability: mongoose.Schema.Types.Mixed, // free-form schedule object
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

module.exports = mongoose.model('ProviderProfile', providerProfileSchema, 'providerprofiles');
