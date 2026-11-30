// The services providers can ask to offer (SCHEMA.md 4.11). The owner or a super-admin creates and edits them in
// the Admin API; the Client API shows the active ones to every provider of the listed professions. Services are
// switched off (isActive false), never deleted, and editing one never touches cards or accesses that already exist.
// eligibility rule: provider ratingAvg >= minRating AND ratingAvg < maxRating, and a provider without ratings sees
// only services with no eligibility. The Admin API does not enforce it; the Client API does when the provider asks.

const mongoose = require('mongoose');

const priceReferenceSchema = new mongoose.Schema(
  {
    min: { type: Number, required: true, min: 0.01, max: 100000 },
    max: { type: Number, required: true, min: 0.01, max: 100000 },
  },
  { _id: false }
);

const eligibilitySchema = new mongoose.Schema(
  {
    minRating: { type: Number, min: 0, max: 5 },
    maxRating: { type: Number, min: 0, max: 5 },
  },
  { _id: false }
);

const textList = (maxItems, minLength, maxLength) => ({
  validator: (list) =>
    list.length <= maxItems && list.every((item) => typeof item === 'string' && item.length >= minLength && item.length <= maxLength),
  message: `up to ${maxItems} items of ${minLength} to ${maxLength} characters`,
});

const serviceCatalogSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, immutable: true, match: /^[a-z0-9][a-z0-9_-]{2,39}$/ },
    nameAr: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    nameEn: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    descriptionAr: { type: String, trim: true, maxlength: 1000 },
    descriptionEn: { type: String, trim: true, maxlength: 1000 },
    professionIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Profession' }],
      validate: { validator: (ids) => ids.length >= 1 && ids.length <= 5, message: 'professionIds must have 1 to 5 items' },
    },
    isActive: { type: Boolean, required: true, default: true },
    requiresPracticalExam: { type: Boolean, required: true, default: true },
    practicalChecklist: { type: [String], validate: textList(15, 3, 200) },
    requirements: { type: [String], default: undefined, validate: textList(10, 1, 200) },
    durationOptions: {
      type: [Number],
      validate: {
        validator: (list) =>
          list.length >= 1 &&
          list.length <= 6 &&
          new Set(list).size === list.length &&
          list.every((n, i) => Number.isInteger(n) && n >= 15 && n <= 480 && n % 5 === 0 && (i === 0 || list[i - 1] < n)),
        message: 'durationOptions must be 1 to 6 different minutes from 15 to 480, multiples of 5, sorted',
      },
    },
    priceReference: priceReferenceSchema, // EGP (not piastres), SCHEMA.md 4.11
    eligibility: eligibilitySchema,
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

// "Unique when set": the Client API writes rows in this same collection that carry no code.
serviceCatalogSchema.index({ code: 1 }, { unique: true, partialFilterExpression: { code: { $type: 'string' } } });
serviceCatalogSchema.index({ isActive: 1, professionIds: 1 });

// The rules between fields (the request validator checks them too; this is the last line of defense)
serviceCatalogSchema.pre('validate', function () {
  const items = this.practicalChecklist || [];
  if (this.requiresPracticalExam && (items.length < 1 || items.length > 15)) {
    this.invalidate('practicalChecklist', 'practicalChecklist needs 1 to 15 items when requiresPracticalExam is true');
  }
  if (this.priceReference && this.priceReference.min > this.priceReference.max) {
    this.invalidate('priceReference', 'priceReference.min must not be above priceReference.max');
  }
  const rule = this.eligibility;
  if (rule && rule.minRating != null && rule.maxRating != null && rule.minRating >= rule.maxRating) {
    this.invalidate('eligibility', 'eligibility.minRating must be below eligibility.maxRating');
  }
});

module.exports = mongoose.model('ServiceCatalog', serviceCatalogSchema, 'servicecatalogs');
