const mongoose = require('mongoose');

const companySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  logo: {
    type: String,
    default: ''
  },
  website: {
    type: String,
    default: ''
  },
  industry: {
    type: String,
    enum: ['Information Technology', 'Software & SaaS', 'Core Engineering', 'Finance & FinTech', 'Consulting', 'Healthcare & Biotech', 'E-Commerce & Retail', 'Automotive', 'Other'],
    default: 'Software & SaaS'
  },
  description: {
    type: String,
    default: ''
  },
  location: {
    type: String,
    default: 'Bengaluru / Hyderabad / Remote'
  },
  contactPerson: {
    name: { type: String, default: '' },
    email: { type: String, default: '' },
    phone: { type: String, default: '' }
  },
  tier: {
    type: String,
    enum: ['Tier 1 (Dream)', 'Tier 2 (Super Dream)', 'Tier 3 (Mass/Core)'],
    default: 'Tier 1 (Dream)'
  },
  active: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('Company', 'companies', mongoose.model('Company', companySchema));
